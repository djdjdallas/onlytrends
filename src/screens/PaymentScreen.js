import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';
import { PRICE, TOTAL_PHOTOS, FREE_PHOTOS } from '../constants/styles';
import { createPaymentIntent, unlockGeneration } from '../lib/supabase';

// Stripe is initialized in App.js via StripeProvider
// Import will be used when @stripe/stripe-react-native is properly configured
let useStripe;
try {
  useStripe = require('@stripe/stripe-react-native').useStripe;
} catch (e) {
  // Stripe not available in Expo Go - provide fallback
  useStripe = () => ({
    initPaymentSheet: async () => ({ error: null }),
    presentPaymentSheet: async () => ({ error: null }),
  });
}

export default function PaymentScreen({ navigation, route }) {
  const { generationId, onSuccess } = route.params;
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initializePayment();
  }, []);

  const initializePayment = async () => {
    setLoading(true);
    try {
      const { clientSecret, ephemeralKey, customerId } =
        await createPaymentIntent(generationId);

      const { error } = await initPaymentSheet({
        merchantDisplayName: 'ShotAI',
        customerId,
        customerEphemeralKeySecret: ephemeralKey,
        paymentIntentClientSecret: clientSecret,
        defaultBillingDetails: {
          name: 'ShotAI User',
        },
        style: 'alwaysDark',
      });

      if (!error) {
        setReady(true);
      } else {
        Alert.alert('Error', 'Failed to initialize payment. Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to set up payment. Please try again.');
      console.error('Payment init error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!ready) return;

    setLoading(true);
    try {
      const { error } = await presentPaymentSheet();

      if (error) {
        if (error.code !== 'Canceled') {
          Alert.alert('Payment Failed', error.message);
        }
      } else {
        // Payment succeeded — unlock generation
        await unlockGeneration(generationId);

        Alert.alert(
          'Payment Successful!',
          `All ${TOTAL_PHOTOS} photos are now unlocked.`,
          [
            {
              text: 'View Photos',
              onPress: () => {
                if (onSuccess) onSuccess();
                navigation.goBack();
              },
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
      console.error('Payment error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.mainIcon}>📸</Text>
        </View>

        <Text style={styles.title}>Unlock All Photos</Text>
        <Text style={styles.subtitle}>
          Get access to all {TOTAL_PHOTOS} AI-generated professional photos
        </Text>

        <View style={styles.priceCard}>
          <Text style={styles.price}>${PRICE}</Text>
          <Text style={styles.priceLabel}>One-time payment</Text>
        </View>

        <View style={styles.features}>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>
              {TOTAL_PHOTOS} high-quality AI photos
            </Text>
          </View>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>
              Download in full resolution
            </Text>
          </View>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>
              Access forever — no subscription
            </Text>
          </View>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>
              Save to camera roll instantly
            </Text>
          </View>
        </View>

        <View style={styles.freeInfo}>
          <Text style={styles.freeInfoText}>
            You already have {FREE_PHOTOS} photos free — unlock{' '}
            {TOTAL_PHOTOS - FREE_PHOTOS} more!
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.payButton, (!ready || loading) && styles.buttonDisabled]}
          onPress={handlePayment}
          disabled={!ready || loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.payText}>Pay ${PRICE}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.skipButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.skipText}>Maybe later</Text>
        </TouchableOpacity>

        <Text style={styles.secureText}>
          🔒 Secure payment powered by Stripe
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.dark,
    paddingHorizontal: SPACING.lg,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.accent + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  mainIcon: {
    fontSize: 48,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
    lineHeight: 22,
  },
  priceCard: {
    backgroundColor: COLORS.accent,
    borderRadius: 20,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxl,
    alignItems: 'center',
    marginBottom: SPACING.xl,
    ...SHADOWS.button,
  },
  price: {
    fontSize: 48,
    fontWeight: FONTS.weights.heavy,
    color: COLORS.white,
  },
  priceLabel: {
    fontSize: FONTS.sizes.sm,
    color: 'rgba(255,255,255,0.8)',
    marginTop: SPACING.xs,
  },
  features: {
    width: '100%',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  featureCheck: {
    fontSize: 18,
    color: COLORS.success,
    fontWeight: FONTS.weights.bold,
  },
  featureText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textPrimary,
  },
  freeInfo: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  freeInfoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  footer: {
    paddingBottom: SPACING.xl,
    alignItems: 'center',
  },
  payButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    width: '100%',
    alignItems: 'center',
    ...SHADOWS.button,
  },
  buttonDisabled: {
    backgroundColor: COLORS.textMuted,
    shadowOpacity: 0,
  },
  payText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
  },
  skipButton: {
    marginTop: SPACING.md,
    padding: SPACING.sm,
  },
  skipText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
  },
  secureText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginTop: SPACING.md,
  },
});
