import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  TouchableOpacity,
  StatusBar,
  Modal,
  ScrollView,
} from 'react-native';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';

const { width, height } = Dimensions.get('window');

const FEATURES = [
  {
    icon: '📸',
    title: 'Upload Reference Photos',
    description: 'Pick 5-10 of your best photos as reference material for AI generation',
  },
  {
    icon: '🎨',
    title: 'Choose Content Style',
    description: 'Teaser, Glamour, Lifestyle, Banner, or Twitter Hook — tailored for your brand',
  },
  {
    icon: '✨',
    title: 'AI-Powered Generation',
    description: 'Our AI creates 20 stunning promo images optimized for your chosen platform',
  },
  {
    icon: '💬',
    title: 'Smart Captions',
    description: 'AI-generated captions ready to copy and paste for Twitter, Reddit & more',
  },
];

export default function OnboardingScreen({ navigation }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const featureAnims = useRef(
    FEATURES.map(() => new Animated.Value(0))
  ).current;
  const [showAgeGate, setShowAgeGate] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    FEATURES.forEach((_, index) => {
      Animated.timing(featureAnims[index], {
        toValue: 1,
        duration: 600,
        delay: 400 + index * 150,
        useNativeDriver: true,
      }).start();
    });
  }, []);

  const handleGetStarted = () => {
    setShowAgeGate(true);
  };

  const handleAgeConfirm = () => {
    setShowAgeGate(false);
    navigation.navigate('Auth');
  };

  const handleAgeDecline = () => {
    setShowAgeGate(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.header,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.logoRow}>
            <Text style={styles.logo}>Fan</Text>
            <Text style={styles.logoAccent}>Shot</Text>
          </View>
          <Text style={styles.tagline}>
            AI-powered promo content for creators
          </Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              For OnlyFans, Fansly & Patreon creators
            </Text>
          </View>
        </Animated.View>

        <View style={styles.features}>
          {FEATURES.map((feature, index) => (
            <Animated.View
              key={feature.title}
              style={[
                styles.featureCard,
                {
                  opacity: featureAnims[index],
                  transform: [
                    {
                      translateX: featureAnims[index].interpolate({
                        inputRange: [0, 1],
                        outputRange: [30, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.featureIcon}>{feature.icon}</Text>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>
                  {feature.description}
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>

        <Text style={styles.notice}>
          FanShot generates tasteful marketing content only. No explicit material.
        </Text>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.button}
            onPress={handleGetStarted}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        visible={showAgeGate}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAgeGate(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalWarningIcon}>&#9888;</Text>
            <Text style={styles.modalTitle}>Age Verification</Text>
            <Text style={styles.modalMessage}>
              FanShot is a tool for adult content creators aged 18 and over. By
              continuing, you confirm that you are at least 18 years old and that
              you use or intend to use adult content platforms such as OnlyFans,
              Fansly, or Patreon for adult content.
            </Text>

            <TouchableOpacity
              style={styles.modalConfirmButton}
              onPress={handleAgeConfirm}
              activeOpacity={0.8}
            >
              <Text style={styles.modalConfirmText}>I am 18+ — Continue</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalDeclineButton}
              onPress={handleAgeDecline}
              activeOpacity={0.8}
            >
              <Text style={styles.modalDeclineText}>I am under 18</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.dark,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: height * 0.08,
    paddingBottom: SPACING.xxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logoRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    fontSize: FONTS.sizes.hero,
    fontWeight: FONTS.weights.heavy,
    color: COLORS.white,
  },
  logoAccent: {
    fontSize: FONTS.sizes.hero,
    fontWeight: FONTS.weights.heavy,
    color: COLORS.accent,
  },
  tagline: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  badge: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.accent + '20',
    borderRadius: 20,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderWidth: 1,
    borderColor: COLORS.accent + '40',
  },
  badgeText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.accent,
    fontWeight: FONTS.weights.semibold,
  },
  features: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  featureIcon: {
    fontSize: 32,
    marginRight: SPACING.md,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.white,
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  notice: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: SPACING.lg,
    lineHeight: 18,
  },
  footer: {
    alignItems: 'center',
  },
  button: {
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    width: '100%',
    alignItems: 'center',
    ...SHADOWS.button,
  },
  buttonText: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.dark,
  },
  // Age Gate Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: SPACING.xl,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  modalWarningIcon: {
    fontSize: 48,
    color: COLORS.warning,
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
    marginBottom: SPACING.md,
  },
  modalMessage: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  modalConfirmButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    paddingVertical: SPACING.md,
    width: '100%',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    ...SHADOWS.button,
  },
  modalConfirmText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.dark,
  },
  modalDeclineButton: {
    borderRadius: 14,
    paddingVertical: SPACING.md,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  modalDeclineText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.medium,
    color: COLORS.textSecondary,
  },
});
