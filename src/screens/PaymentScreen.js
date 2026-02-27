import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StatusBar,
  ScrollView,
} from 'react-native';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';
import { CREDIT_PACKS } from '../constants/styles';
import { createPaymentIntent } from '../lib/supabase';

let useStripe;
try {
  useStripe = require('@stripe/stripe-react-native').useStripe;
} catch (e) {
  useStripe = () => ({
    initPaymentSheet: async () => ({ error: null }),
    presentPaymentSheet: async () => ({ error: null }),
  });
}

export default function PaymentScreen({ navigation }) {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [selectedPack, setSelectedPack] = useState(CREDIT_PACKS[1]); // Default: Creator
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (selectedPack) initializePayment(selectedPack.id);
  }, [selectedPack]);

  const initializePayment = async (packId) => {
    setLoading(true);
    setReady(false);
    try {
      const { clientSecret, ephemeralKey, customerId } =
        await createPaymentIntent(packId);

      const { error } = await initPaymentSheet({
        merchantDisplayName: 'FanShot',
        customerId,
        customerEphemeralKeySecret: ephemeralKey,
        paymentIntentClientSecret: clientSecret,
        defaultBillingDetails: { name: 'FanShot Creator' },
        style: 'alwaysDark',
      });

      if (!error) setReady(true);
      else Alert.alert('Error', 'Failed to initialize payment. Please try again.');
    } catch (error) {
      Alert.alert('Error', 'Failed to set up payment. Please try again.');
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
        Alert.alert(
          'Payment Successful!',
          `${selectedPack.credits} credits have been added to your account.`,
          [{ text: 'Continue', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.mainIcon}>✨</Text>
          <Text style={styles.title}>Get More Credits</Text>
          <Text style={styles.subtitle}>
            Each credit generates one AI-enhanced image
          </Text>
        </View>

        <View style={styles.packs}>
          {CREDIT_PACKS.map((pack) => {
            const isSelected = selectedPack?.id === pack.id;
            return (
              <TouchableOpacity
                key={pack.id}
                style={[styles.packCard, isSelected && styles.packCardSelected]}
                onPress={() => setSelectedPack(pack)}
                activeOpacity={0.7}
              >
                {pack.popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>POPULAR</Text>
                  </View>
                )}
                <Text style={styles.packName}>{pack.name}</Text>
                <Text style={styles.packCredits}>{pack.credits} credits</Text>
                <Text style={styles.packPrice}>${pack.price}</Text>
                <Text style={styles.packPer}>{pack.perImage}/image</Text>
                {isSelected && (
                  <View style={styles.selectedIndicator}>
                    <Text style={styles.selectedCheck}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.features}>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>Credits never expire</Text>
          </View>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>Use across any style or platform</Text>
          </View>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>AI captions included with every generation</Text>
          </View>
          <View style={styles.featureRow}>
            <Text style={styles.featureCheck}>✓</Text>
            <Text style={styles.featureText}>Full resolution downloads</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.payButton, (!ready || loading) && styles.buttonDisabled]}
          onPress={handlePayment}
          disabled={!ready || loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.dark} />
          ) : (
            <Text style={styles.payText}>
              Buy {selectedPack?.credits} Credits — ${selectedPack?.price}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipButton} onPress={() => navigation.goBack()}>
          <Text style={styles.skipText}>Maybe later</Text>
        </TouchableOpacity>

        <Text style={styles.secureText}>Secure payment powered by Stripe</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.dark, paddingHorizontal: SPACING.lg },
  scrollContent: { paddingTop: SPACING.lg },
  header: { alignItems: 'center', marginBottom: SPACING.xl },
  mainIcon: { fontSize: 48, marginBottom: SPACING.md },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: FONTS.weights.bold, color: COLORS.white, marginBottom: SPACING.sm },
  subtitle: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary, textAlign: 'center' },
  packs: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.xl },
  packCard: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 20, padding: SPACING.md,
    alignItems: 'center', borderWidth: 1, borderColor: COLORS.cardBorder, ...SHADOWS.card,
  },
  packCardSelected: { borderColor: COLORS.accent, borderWidth: 2 },
  popularBadge: {
    position: 'absolute', top: -10,
    backgroundColor: COLORS.accent, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  popularText: { fontSize: 10, fontWeight: FONTS.weights.bold, color: COLORS.dark },
  packName: { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.bold, color: COLORS.white, marginTop: SPACING.sm, marginBottom: SPACING.xs },
  packCredits: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, marginBottom: SPACING.md },
  packPrice: { fontSize: FONTS.sizes.xl, fontWeight: FONTS.weights.heavy, color: COLORS.accent },
  packPer: { fontSize: FONTS.sizes.xs, color: COLORS.textMuted, marginTop: SPACING.xs },
  selectedIndicator: {
    position: 'absolute', top: 10, right: 10,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center',
  },
  selectedCheck: { color: COLORS.dark, fontSize: 14, fontWeight: FONTS.weights.bold },
  features: { gap: SPACING.md, marginBottom: SPACING.lg },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  featureCheck: { fontSize: 18, color: COLORS.success, fontWeight: FONTS.weights.bold },
  featureText: { fontSize: FONTS.sizes.md, color: COLORS.textPrimary },
  footer: { paddingBottom: SPACING.xl, alignItems: 'center' },
  payButton: { backgroundColor: COLORS.accent, borderRadius: 16, paddingVertical: SPACING.md, width: '100%', alignItems: 'center', ...SHADOWS.button },
  buttonDisabled: { backgroundColor: COLORS.textMuted, shadowOpacity: 0 },
  payText: { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.bold, color: COLORS.dark },
  skipButton: { marginTop: SPACING.md, padding: SPACING.sm },
  skipText: { fontSize: FONTS.sizes.md, color: COLORS.textSecondary },
  secureText: { fontSize: FONTS.sizes.xs, color: COLORS.textMuted, marginTop: SPACING.md },
});
