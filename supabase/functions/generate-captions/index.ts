// Supabase Edge Function: generate-captions
// Calls OpenAI GPT-4o to generate platform-optimized captions
// Returns 3 captions designed to maximize clicks and curiosity

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const PLATFORM_GUIDELINES: Record<string, string> = {
  twitter:
    'Twitter/X: Keep under 280 characters. Use intrigue and curiosity. Include a call-to-action like "link in bio" or "DM me". Hashtags optional but 1-2 max. Emojis welcome.',
  reddit:
    'Reddit: Write a casual, authentic-sounding title. Avoid obvious self-promotion. Use brackets like [OC] or subreddit-appropriate tags. Be relatable and approachable. No hashtags.',
  instagram:
    'Instagram: Write an engaging caption with 2-4 relevant hashtags at the end. Include a call-to-action. Can be slightly longer. Emojis encouraged.',
  onlyfans:
    'OnlyFans promotion: Tease exclusive content. Create FOMO. Mention subscription benefits. Keep it tasteful but enticing. Include a call-to-action to subscribe.',
  fansly:
    'Fansly promotion: Similar to OnlyFans - tease exclusive content, create urgency, mention subscriber perks. Keep tasteful. Drive subscription clicks.',
};

const STYLE_CONTEXT: Record<string, string> = {
  teaser: 'mysterious and intriguing vibe, silhouette aesthetic',
  glamour: 'professional and elegant glamour photography',
  lifestyle: 'casual and relatable everyday moment',
  banner: 'eye-catching banner/header image for a subscription page',
  twitter_hook: 'attention-grabbing portrait designed to stop the scroll',
};

serve(async (req) => {
  try {
    const { generation_id, platform } = await req.json();

    if (!generation_id || !platform) {
      return new Response(
        JSON.stringify({ error: 'generation_id and platform are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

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

    const platformGuide =
      PLATFORM_GUIDELINES[platform] || PLATFORM_GUIDELINES.twitter;
    const styleContext =
      STYLE_CONTEXT[generation.style] || STYLE_CONTEXT.glamour;

    // Call OpenAI GPT-4o
    const openaiResponse = await fetch(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: `You are a social media copywriter for adult content creators. Generate exactly 3 short captions optimized for the specified platform. The captions should:
- Tease without being explicit
- Maximize curiosity and drive clicks to a subscription page
- Be tasteful and app-store appropriate (no explicit language)
- Match the content style described
- Follow platform-specific best practices

Return ONLY a JSON array of 3 strings. No other text.`,
            },
            {
              role: 'user',
              content: `Generate 3 captions for this content:
- Platform: ${platformGuide}
- Content style: ${styleContext}
- Goal: Drive clicks to creator's subscription page

Return as JSON array: ["caption1", "caption2", "caption3"]`,
            },
          ],
          temperature: 0.8,
          max_tokens: 500,
        }),
      }
    );

    if (!openaiResponse.ok) {
      const error = await openaiResponse.text();
      throw new Error(`OpenAI API error: ${error}`);
    }

    const openaiData = await openaiResponse.json();
    const content = openaiData.choices[0]?.message?.content?.trim();

    let captions: string[];
    try {
      captions = JSON.parse(content);
      if (!Array.isArray(captions) || captions.length !== 3) {
        throw new Error('Invalid format');
      }
    } catch {
      // Fallback: split by newlines or use defaults
      captions = [
        'New content just dropped... you don\'t want to miss this 🔥',
        'The things I share with my subscribers... link in bio 💋',
        'Exclusive content waiting for you. Come see what the hype is about ✨',
      ];
    }

    // Store captions back to the generation
    await supabase
      .from('generations')
      .update({ captions })
      .eq('id', generation_id);

    return new Response(
      JSON.stringify({ captions }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Caption generation error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to generate captions',
        captions: [
          'New content alert 🔥 Link in bio',
          'You won\'t believe what I just posted... 👀',
          'Exclusive content just for my subscribers ✨',
        ],
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
