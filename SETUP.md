# FanShot - Setup Guide

AI-powered promo content generator for OnlyFans, Fansly, and Patreon creators.

## Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- A Supabase account (https://supabase.com)
- A Replicate account (https://replicate.com)
- An OpenAI account (https://platform.openai.com)
- A Stripe account (https://stripe.com)

## 1. Install Dependencies

```bash
npm install
```

## 2. Supabase Setup

1. Create a new Supabase project at https://app.supabase.com
2. Run the migration SQL in the SQL editor:
   - Open `supabase/migrations/001_initial_schema.sql`
   - Paste and run it in: Supabase Dashboard → SQL Editor → New Query
3. Get your credentials from: Settings → API
   - Project URL
   - `anon` public key
   - `service_role` secret key
4. Update `src/lib/supabase.js` with your URL and anon key

### Deploy Edge Functions

```bash
# Install Supabase CLI
npm install -g supabase

# Link your project
supabase link --project-ref your-project-ref

# Set secrets
supabase secrets set REPLICATE_API_TOKEN=r8_your_token
supabase secrets set OPENAI_API_KEY=sk-your_openai_key
supabase secrets set STRIPE_SECRET_KEY=sk_test_your_key

# Deploy functions
supabase functions deploy generate-photos
supabase functions deploy generate-captions
supabase functions deploy create-payment
```

## 3. Replicate Setup

1. Sign up at https://replicate.com
2. Get your API token from: Account → API Tokens
3. Set it as a Supabase secret (see above)
4. Models used:
   - `zsxkib/instant-id` — likeness preservation from reference photos
   - NSFW classifier — content moderation before showing results

## 4. OpenAI Setup

1. Get an API key from https://platform.openai.com/api-keys
2. Set it as a Supabase secret (see above)
3. Used for GPT-4o caption generation optimized per platform

## 5. Stripe Setup

1. Create a Stripe account at https://stripe.com
2. Get your keys from: Developers → API Keys
3. Update `App.js` with your publishable key
4. Set the secret key as a Supabase secret (see above)
5. Credit packs:
   - Starter: $7.99 = 20 image credits
   - Creator: $14.99 = 50 image credits
   - Pro: $29.99 = 150 image credits

## 6. Run the App

```bash
# Start Expo dev server
npx expo start

# Run on iOS simulator
npx expo start --ios

# Run on Android emulator
npx expo start --android
```

## Project Structure

```
├── App.js                              # Root with nav + Stripe provider
├── src/
│   ├── constants/
│   │   ├── theme.js                    # Colors (#0d0010, #c9a96e), spacing, fonts
│   │   └── styles.js                   # Content styles, platforms, credit packs, crops
│   ├── hooks/
│   │   └── useAuth.js                  # Auth state hook
│   ├── lib/
│   │   ├── auth.js                     # Auth helper functions
│   │   └── supabase.js                 # Supabase client, uploads, generations, credits
│   └── screens/
│       ├── OnboardingScreen.js         # Welcome + 18+ age gate
│       ├── AuthScreen.js               # Sign up / Sign in
│       ├── UploadScreen.js             # Photo picker (5-10 reference photos)
│       ├── StylePickerScreen.js        # 5 content styles (Teaser, Glamour, etc.)
│       ├── PlatformPickerScreen.js     # Platform selection (OF, Fansly, Twitter, etc.)
│       ├── ProcessingScreen.js         # Generation progress + moderation
│       ├── ResultsScreen.js            # Photo gallery + AI captions with copy
│       ├── PaymentScreen.js            # Credit pack purchase (Stripe)
│       ├── DownloadScreen.js           # Save to camera roll with platform crops
│       └── ErrorScreen.js              # Error handling with retry
├── supabase/
│   ├── functions/
│   │   ├── generate-photos/            # Replicate API + NSFW moderation
│   │   ├── generate-captions/          # OpenAI GPT-4o caption generation
│   │   └── create-payment/             # Stripe credit pack payments
│   └── migrations/
│       └── 001_initial_schema.sql      # DB schema with RLS + 3 free credits
└── .env.example                        # Environment variable template
```

## App Flow

1. **Onboarding** → Feature overview + 18+ age verification
2. **Auth** → Sign up (3 free credits) or sign in
3. **Upload** → Pick 5-10 reference photos from camera roll
4. **Style Picker** → Choose: Teaser, Glamour, Lifestyle, Banner, or Twitter Hook
5. **Platform Picker** → Choose: Twitter/X, Reddit, Instagram, OnlyFans, or Fansly
6. **Processing** → Photos uploaded, AI generates 20 images + NSFW moderation
7. **Results** → Gallery + 3 AI-generated captions with one-tap copy
8. **Payment** → Credit packs ($7.99/20, $14.99/50, $29.99/150)
9. **Download** → Save to camera roll with platform-optimized crops

## App Store Compliance

- All generation prompts include explicit SFW safety prefixes
- NSFW classifier runs on every generated image before display
- 18+ age verification required on first launch
- No explicit content is generated (glamour/boudoir aesthetic only)
- Category: Photo & Video

## Key Security Features

- Replicate API key server-side only (Edge Function)
- OpenAI API key server-side only (Edge Function)
- Stripe secret key server-side only (Edge Function)
- Supabase Row Level Security on all tables
- User profile auto-created on signup with 3 free credits
