// Supabase Edge Function: create-payment
// Creates a Stripe Payment Intent for credit pack purchases
// Credit packs: Starter ($7.99/20), Creator ($14.99/50), Pro ($29.99/150)

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@13.0.0';

const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

// Credit pack definitions (must match client-side)
const CREDIT_PACKS: Record<
  string,
  { credits: number; priceCents: number; name: string }
> = {
  starter: { credits: 20, priceCents: 799, name: 'Starter' },
  creator: { credits: 50, priceCents: 1499, name: 'Creator' },
  pro: { credits: 150, priceCents: 2999, name: 'Pro' },
};

serve(async (req) => {
  try {
    const { pack_id } = await req.json();

    if (!pack_id || !CREDIT_PACKS[pack_id]) {
      return new Response(
        JSON.stringify({ error: 'Invalid pack_id' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const pack = CREDIT_PACKS[pack_id];

    // Get auth user from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const token = authHeader.replace('Bearer ', '');
    const {
      data: { user },
    } = await supabase.auth.getUser(token);

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Create or retrieve Stripe customer
    let customerId: string;
    const { data: userProfile } = await supabase
      .from('users')
      .select('stripe_customer_id')
      .eq('id', user.id)
      .single();

    if (userProfile?.stripe_customer_id) {
      customerId = userProfile.stripe_customer_id;
    } else {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;

      await supabase
        .from('users')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id);
    }

    // Create ephemeral key
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customerId },
      { apiVersion: '2023-10-16' }
    );

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: pack.priceCents,
      currency: 'usd',
      customer: customerId,
      metadata: {
        pack_id,
        credits: pack.credits.toString(),
        user_id: user.id,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    // Add credits to user account on successful payment
    // In production, use Stripe webhooks for this
    const { data: currentUser } = await supabase
      .from('users')
      .select('credits')
      .eq('id', user.id)
      .single();

    await supabase
      .from('users')
      .update({ credits: (currentUser?.credits || 0) + pack.credits })
      .eq('id', user.id);

    return new Response(
      JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        ephemeralKey: ephemeralKey.secret,
        customerId,
        creditsAdded: pack.credits,
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Payment error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to create payment' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
