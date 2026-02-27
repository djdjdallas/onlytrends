export const STYLES = [
  {
    id: 'teaser',
    title: 'Teaser',
    description: 'Mysterious, silhouette-forward promo shots that build curiosity',
    icon: '🌙',
    prompt: 'Glamour photography, mysterious silhouette, dramatic rim lighting, elegant pose, artistic shadow play, high-end boudoir aesthetic, moody atmosphere, editorial quality',
    color: '#8b5cf6',
  },
  {
    id: 'glamour',
    title: 'Glamour',
    description: 'Soft lighting, professional feel perfect for subscription pages',
    icon: '✨',
    prompt: 'Professional glamour photography, soft diffused lighting, beautiful skin tones, elegant pose, luxury aesthetic, high-end beauty photography, magazine quality portrait',
    color: '#c9a96e',
  },
  {
    id: 'lifestyle',
    title: 'Lifestyle',
    description: 'Casual, relatable shots optimized for high Reddit engagement',
    icon: '🏡',
    prompt: 'Lifestyle photography, natural candid pose, warm natural lighting, cozy atmosphere, relatable authentic feel, instagram aesthetic, soft focus background, approachable',
    color: '#f472b6',
  },
  {
    id: 'banner',
    title: 'Banner',
    description: 'Wide format headers for OnlyFans & Fansly subscription pages',
    icon: '🖼',
    prompt: 'Wide cinematic banner photography, dramatic wide-angle composition, professional header image, luxurious setting, editorial wide shot, bold composition, landscape orientation',
    color: '#06b6d4',
    aspectRatio: '3:1',
  },
  {
    id: 'twitter_hook',
    title: 'Twitter Hook',
    description: 'Portrait crop optimized to stop the scroll on Twitter/X feeds',
    icon: '🐦',
    prompt: 'Eye-catching portrait photography, bold composition, high contrast, attention-grabbing pose, vertical crop, social media optimized, punchy colors, scroll-stopping image',
    color: '#3b82f6',
    aspectRatio: '3:4',
  },
];

export const PLATFORMS = [
  { id: 'twitter', name: 'Twitter/X', icon: '🐦', color: '#1da1f2' },
  { id: 'reddit', name: 'Reddit', icon: '🤖', color: '#ff4500' },
  { id: 'instagram', name: 'Instagram', icon: '📸', color: '#e1306c' },
  { id: 'onlyfans', name: 'OnlyFans', icon: '💎', color: '#00aff0' },
  { id: 'fansly', name: 'Fansly', icon: '💜', color: '#1fa1e0' },
];

export const CREDIT_PACKS = [
  {
    id: 'starter',
    name: 'Starter',
    credits: 20,
    price: 7.99,
    priceCents: 799,
    perImage: '$0.40',
    popular: false,
  },
  {
    id: 'creator',
    name: 'Creator',
    credits: 50,
    price: 14.99,
    priceCents: 1499,
    perImage: '$0.30',
    popular: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    credits: 150,
    price: 29.99,
    priceCents: 2999,
    perImage: '$0.20',
    popular: false,
  },
];

export const FREE_CREDITS = 3;
export const TOTAL_PHOTOS = 20;

export const PLATFORM_CROPS = {
  twitter: { width: 1200, height: 675, label: '16:9' },
  reddit: { width: 1080, height: 1080, label: '1:1' },
  instagram: { width: 1080, height: 1350, label: '4:5' },
  onlyfans: { width: 1920, height: 640, label: '3:1 Banner' },
  fansly: { width: 1920, height: 640, label: '3:1 Banner' },
};
