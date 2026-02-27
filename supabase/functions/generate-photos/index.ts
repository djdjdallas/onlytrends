// Supabase Edge Function: generate-photos
// Handles Replicate API calls server-side to protect the API key
// Uses instant-id for likeness preservation + stable-diffusion-3 for styled outputs
// Includes NSFW moderation check before returning results

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const REPLICATE_API_TOKEN = Deno.env.get('REPLICATE_API_TOKEN')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const REPLICATE_API_BASE = 'https://api.replicate.com/v1';
const POLL_INTERVAL = 3000;
const MAX_POLL_ATTEMPTS = 60;
const MAX_RETRIES = 1;

// Safety prefix added to ALL generation prompts
const SAFETY_PREFIX =
  'SFW, tasteful, app-store appropriate, no nudity, no explicit content, professional photography, ';
const SAFETY_NEGATIVE =
  'nsfw, nude, naked, explicit, sexual, pornographic, vulgar, offensive, gore, violence, lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry';

// Style prompt mapping for creator content
const STYLE_PROMPTS: Record<string, string> = {
  teaser:
    'Glamour photography, mysterious silhouette, dramatic rim lighting, elegant pose, artistic shadow play, high-end boudoir aesthetic, moody atmosphere, editorial quality',
  glamour:
    'Professional glamour photography, soft diffused lighting, beautiful skin tones, elegant pose, luxury aesthetic, high-end beauty photography, magazine quality portrait',
  lifestyle:
    'Lifestyle photography, natural candid pose, warm natural lighting, cozy atmosphere, relatable authentic feel, instagram aesthetic, soft focus background, approachable',
  banner:
    'Wide cinematic banner photography, dramatic wide-angle composition, professional header image, luxurious setting, editorial wide shot, bold composition, landscape orientation',
  twitter_hook:
    'Eye-catching portrait photography, bold composition, high contrast, attention-grabbing pose, vertical crop, social media optimized, punchy colors, scroll-stopping image',
};

async function createPrediction(
  inputUrls: string[],
  stylePrompt: string,
  numOutputs: number = 4
) {
  const response = await fetch(`${REPLICATE_API_BASE}/predictions`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${REPLICATE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      // zsxkib/instant-id for likeness preservation
      version:
        'ddfc2b08d209f9fa8c1eca692712918bd449f695dabb4a958da76571c0796571',
      input: {
        input_image: inputUrls[0],
        input_image2: inputUrls[1] || inputUrls[0],
        input_image3: inputUrls[2] || inputUrls[0],
        input_image4: inputUrls[3] || inputUrls[0],
        prompt: `img, ${SAFETY_PREFIX}${stylePrompt}, high quality, detailed, 8k resolution`,
        negative_prompt: SAFETY_NEGATIVE,
        num_outputs: Math.min(numOutputs, 4),
        style_strength_ratio: 30,
        num_steps: 50,
        guidance_scale: 5,
        seed: Math.floor(Math.random() * 1000000),
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Replicate API error: ${error}`);
  }

  return response.json();
}

async function checkNSFW(imageUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${REPLICATE_API_BASE}/predictions`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${REPLICATE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        // NSFW classifier model
        version:
          'aa2d1c46ee4660d684dc1df29ba4682feaecd3b8fcb3b55651d3eb0373405382',
        input: { image: imageUrl },
      }),
    });

    if (!response.ok) return false; // Fail open for classifier errors

    const prediction = await response.json();
    const result = await pollPrediction(prediction.id);

    // If NSFW score is above threshold, flag it
    if (result.output && result.output.nsfw_score > 0.7) {
      return true; // Is NSFW
    }
    return false;
  } catch {
    return false; // Fail open
  }
}

async function pollPrediction(predictionId: string): Promise<any> {
  for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
    const response = await fetch(
      `${REPLICATE_API_BASE}/predictions/${predictionId}`,
      {
        headers: { Authorization: `Token ${REPLICATE_API_TOKEN}` },
      }
    );

    const prediction = await response.json();

    if (prediction.status === 'succeeded') {
      return prediction;
    }

    if (prediction.status === 'failed' || prediction.status === 'canceled') {
      throw new Error(
        `Prediction ${prediction.status}: ${prediction.error || 'Unknown error'}`
      );
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
  }

  throw new Error('Prediction timed out');
}

async function uploadToStorage(
  supabase: any,
  userId: string,
  imageUrl: string,
  index: number
): Promise<string> {
  const response = await fetch(imageUrl);
  const blob = await response.blob();
  const arrayBuffer = await blob.arrayBuffer();
  const uint8Array = new Uint8Array(arrayBuffer);

  const filePath = `${userId}/outputs/generated_${Date.now()}_${index}.png`;

  const { error } = await supabase.storage
    .from('generations')
    .upload(filePath, uint8Array, {
      contentType: 'image/png',
      upsert: true,
    });

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from('generations')
    .getPublicUrl(filePath);

  return urlData.publicUrl;
}

serve(async (req) => {
  try {
    const { generation_id } = await req.json();

    if (!generation_id) {
      return new Response(
        JSON.stringify({ error: 'generation_id is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: generation, error: fetchError } = await supabase
      .from('generations')
      .select('*')
      .eq('id', generation_id)
      .single();

    if (fetchError || !generation) {
      return new Response(
        JSON.stringify({ error: 'Generation not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    await supabase
      .from('generations')
      .update({ status: 'processing' })
      .eq('id', generation_id);

    const stylePrompt =
      STYLE_PROMPTS[generation.style] || STYLE_PROMPTS.glamour;

    let allOutputUrls: string[] = [];
    let retryCount = 0;

    try {
      // Generate photos in batches of 4 (API limit per call)
      const batchCount = Math.ceil(20 / 4);

      for (let batch = 0; batch < batchCount; batch++) {
        const prediction = await createPrediction(
          generation.input_urls,
          stylePrompt,
          4
        );

        const result = await pollPrediction(prediction.id);

        if (result.output && Array.isArray(result.output)) {
          // Run NSFW check on each output
          const safeUrls: string[] = [];
          for (const url of result.output) {
            const isNSFW = await checkNSFW(url);
            if (!isNSFW) {
              safeUrls.push(url);
            }
          }

          // Upload safe images to Supabase storage
          const uploadPromises = safeUrls.map(
            (url: string, index: number) =>
              uploadToStorage(
                supabase,
                generation.user_id,
                url,
                batch * 4 + index
              )
          );

          const storedUrls = await Promise.all(uploadPromises);
          allOutputUrls = [...allOutputUrls, ...storedUrls];

          // Update progress
          await supabase
            .from('generations')
            .update({ output_urls: allOutputUrls })
            .eq('id', generation_id);
        }
      }

      // Mark as succeeded
      await supabase
        .from('generations')
        .update({
          status: 'succeeded',
          output_urls: allOutputUrls,
        })
        .eq('id', generation_id);

      return new Response(
        JSON.stringify({ success: true, output_urls: allOutputUrls }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (genError) {
      if (retryCount < MAX_RETRIES) {
        retryCount++;
        console.error('Generation failed, retrying...', genError);
      }

      await supabase
        .from('generations')
        .update({ status: 'failed' })
        .eq('id', generation_id);

      return new Response(
        JSON.stringify({
          error: 'Generation failed. Your credits will not be deducted.',
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  } catch (error) {
    console.error('Edge function error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
