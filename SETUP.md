# ShotAI - Setup Guide

## Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- A Supabase account (https://supabase.com)
- A Replicate account (https://replicate.com)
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
supabase secrets set STRIPE_SECRET_KEY=sk_test_your_key

# Deploy functions
supabase functions deploy generate-photos
supabase functions deploy create-payment
```

## 3. Replicate Setup

1. Sign up at https://replicate.com
2. Get your API token from: Account → API Tokens
3. Set it as a Supabase secret (see above)
4. The app uses the PhotoMaker model for multi-image input

## 4. Stripe Setup

1. Create a Stripe account at https://stripe.com
2. Get your keys from: Developers → API Keys
3. Update `App.js` with your publishable key
4. Set the secret key as a Supabase secret (see above)

## 5. Run the App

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
├── App.js                          # Root component with navigation
├── src/
│   ├── constants/
│   │   ├── theme.js                # Colors, spacing, fonts
│   │   └── styles.js               # Photo style definitions
│   ├── hooks/
│   │   └── useAuth.js              # Auth state hook
│   ├── lib/
│   │   ├── auth.js                 # Auth helper functions
│   │   └── supabase.js             # Supabase client & API helpers
│   └── screens/
│       ├── OnboardingScreen.js     # Welcome/feature overview
│       ├── AuthScreen.js           # Sign up / Sign in
│       ├── UploadScreen.js         # Photo picker (5-10 selfies)
│       ├── StylePickerScreen.js    # Style selection grid
│       ├── ProcessingScreen.js     # Generation progress
│       ├── ResultsScreen.js        # Photo gallery with paywall
│       ├── PaymentScreen.js        # Stripe payment
│       ├── DownloadScreen.js       # Save to camera roll
│       └── ErrorScreen.js          # Error handling
├── supabase/
│   ├── functions/
│   │   ├── generate-photos/        # Replicate API edge function
│   │   └── create-payment/         # Stripe payment edge function
│   └── migrations/
│       └── 001_initial_schema.sql  # Database schema with RLS
└── .env.example                    # Environment variable template
```

## App Flow

1. **Onboarding** → Feature overview
2. **Auth** → Sign up or sign in with email
3. **Upload** → Pick 5-10 selfies from camera roll
4. **Style Picker** → Choose Dating, LinkedIn, Headshot, or Social Media
5. **Processing** → Photos uploaded to Supabase, Replicate generates 20 AI photos
6. **Results** → Gallery showing all 20 photos (3 free, rest locked)
7. **Payment** → $9.99 one-time via Stripe to unlock all photos
8. **Download** → Save unlocked photos to camera roll

## Key Security Features

- Replicate API key is server-side only (Edge Function)
- Stripe secret key is server-side only (Edge Function)
- Supabase Row Level Security ensures users only see their own data
- User profile auto-created on signup via database trigger
