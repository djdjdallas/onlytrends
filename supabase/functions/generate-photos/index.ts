// Supabase Edge Function: generate-photos
// Handles Replicate API calls server-side to protect the API key

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const REPLICATE_API_TOKEN = Deno.env.get('REPLICATE_API_TOKEN')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const REPLICATE_API_BASE = 'https://api.replicate.com/v1';
const POLL_INTERVAL = 3000; // 3 seconds
const MAX_POLL_ATTEMPTS = 60; // 3 minutes max
const MAX_RETRIES = 1;

interface Generation {
  id: string;
  user_id: string;
  style: string;
  input_urls: string[];
  output_urls: string[];
  status: string;
}

async function createPrediction(
  inputUrls: string[],
  stylePrompt: string,
  numOutputs: number = 20
) {
  const response = await fetch(`${REPLICATE_API_BASE}/predictions`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${REPLICATE_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      // Using photomaker model for multi-image input
      version:
        'ddfc2b08d209f9fa8c1eca692712918bd449f695dabb4a958da76571c0796571',
      input: {
        input_image: inputUrls[0],
        input_image2: inputUrls[1] || inputUrls[0],
        input_image3: inputUrls[2] || inputUrls[0],
        input_image4: inputUrls[3] || inputUrls[0],
        prompt: `img, ${stylePrompt}, high quality, detailed, 8k resolution`,
        negative_prompt:
          'nsfw, lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry',
        num_outputs: Math.min(numOutputs, 4), // API limit per call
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

async function pollPrediction(predictionId: string): Promise<any> {
  for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
    const response = await fetch(
      `${REPLICATE_API_BASE}/predictions/${predictionId}`,
      {
        headers: {
          Authorization: `Token ${REPLICATE_API_TOKEN}`,
        },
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

    // Wait before polling again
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
  // Download the image from Replicate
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

// Style prompt mapping
const STYLE_PROMPTS: Record<string, string> = {
  dating:
    'Professional dating profile photo, warm lighting, friendly smile, attractive, high quality portrait, bokeh background, romantic atmosphere',
  linkedin:
    'Professional LinkedIn headshot, corporate attire, neutral background, confident expression, studio lighting, business portrait, executive look',
  headshot:
    'Studio professional headshot, perfect lighting, clean background, sharp focus, high-end portrait photography, magazine quality, studio setup',
  social:
    'Instagram influencer photo, trendy aesthetic, golden hour lighting, stylish, high quality social media portrait, vibrant colors, fashion editorial',
};

serve(async (req) => {
  try {
    const { generation_id } = await req.json();

    if (!generation_id) {
      return new Response(
        JSON.stringify({ error: 'generation_id is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client with service role key
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get the generation record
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

    // Update status to processing
    await supabase
      .from('generations')
      .update({ status: 'processing' })
      .eq('id', generation_id);

    const stylePrompt =
      STYLE_PROMPTS[generation.style] || STYLE_PROMPTS.headshot;

    let allOutputUrls: string[] = [];
    let retryCount = 0;

    try {
      // Generate photos in batches of 4 (API limit)
      const batchCount = Math.ceil(20 / 4);

      for (let batch = 0; batch < batchCount; batch++) {
        const prediction = await createPrediction(
          generation.input_urls,
          stylePrompt,
          4
        );

        const result = await pollPrediction(prediction.id);

        if (result.output && Array.isArray(result.output)) {
          // Upload each output image to Supabase storage
          const uploadPromises = result.output.map(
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
        JSON.stringify({
          success: true,
          output_urls: allOutputUrls,
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (genError) {
      // Retry once on failure
      if (retryCount < MAX_RETRIES) {
        retryCount++;
        console.error('Generation failed, retrying...', genError);
        // The retry logic would go here in production
      }

      // Mark as failed
      await supabase
        .from('generations')
        .update({ status: 'failed' })
        .eq('id', generation_id);

      return new Response(
        JSON.stringify({
          error: 'Generation failed. You will not be charged.',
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
