import { createClient } from '@supabase/supabase-js';

// Replace these with your actual Supabase project credentials
const SUPABASE_URL = 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
  },
});

/**
 * Upload an image to Supabase Storage
 */
export async function uploadImage(userId, uri, fileName) {
  const response = await fetch(uri);
  const blob = await response.blob();
  const filePath = `${userId}/${fileName}`;

  const { data, error } = await supabase.storage
    .from('uploads')
    .upload(filePath, blob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) throw error;

  const { data: urlData } = supabase.storage
    .from('uploads')
    .getPublicUrl(filePath);

  return urlData.publicUrl;
}

/**
 * Create a new generation record
 */
export async function createGeneration(userId, style, platform, inputUrls) {
  const { data, error } = await supabase
    .from('generations')
    .insert({
      user_id: userId,
      style,
      platform,
      status: 'pending',
      input_urls: inputUrls,
      output_urls: [],
      captions: [],
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Start the AI generation via Edge Function
 */
export async function startGeneration(generationId) {
  const { data, error } = await supabase.functions.invoke('generate-photos', {
    body: { generation_id: generationId },
  });

  if (error) throw error;
  return data;
}

/**
 * Poll generation status
 */
export async function getGeneration(generationId) {
  const { data, error } = await supabase
    .from('generations')
    .select('*')
    .eq('id', generationId)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get all generations for a user
 */
export async function getUserGenerations(userId) {
  const { data, error } = await supabase
    .from('generations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

/**
 * Get user profile with credits
 */
export async function getUserProfile(userId) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Deduct credits from user
 */
export async function deductCredits(userId, amount) {
  const profile = await getUserProfile(userId);
  if (profile.credits < amount) {
    throw new Error('Insufficient credits');
  }

  const { data, error } = await supabase
    .from('users')
    .update({ credits: profile.credits - amount })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get or create user profile
 */
export async function getOrCreateUser(authUser) {
  const { data: existing } = await supabase
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .single();

  if (existing) return existing;

  const { data, error } = await supabase
    .from('users')
    .insert({
      id: authUser.id,
      email: authUser.email,
      credits: 3,
      platform: {},
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Create a Stripe payment intent via Edge Function for credit packs
 */
export async function createPaymentIntent(packId) {
  const { data, error } = await supabase.functions.invoke('create-payment', {
    body: { pack_id: packId },
  });

  if (error) throw error;
  return data;
}

/**
 * Generate captions via Edge Function
 */
export async function generateCaptions(generationId, platform) {
  const { data, error } = await supabase.functions.invoke('generate-captions', {
    body: { generation_id: generationId, platform },
  });

  if (error) throw error;
  return data;
}
