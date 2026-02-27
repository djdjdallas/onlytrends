import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  StatusBar,
} from 'react-native';
import { COLORS, SPACING, FONTS } from '../constants/theme';
import { getGeneration } from '../lib/supabase';

const { width } = Dimensions.get('window');
const POLL_INTERVAL = 3000;
const ESTIMATED_TIME = 75; // seconds

export default function ProcessingScreen({ navigation, route }) {
  const { generationId, style } = route.params;
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Initializing AI model...');
  const [elapsedTime, setElapsedTime] = useState(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const dotAnims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  // Pulsing animation
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Rotating animation for the icon
  useEffect(() => {
    const rotate = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    rotate.start();
    return () => rotate.stop();
  }, []);

  // Dot animations
  useEffect(() => {
    const animateDots = () => {
      dotAnims.forEach((anim, index) => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(anim, {
              toValue: 1,
              duration: 400,
              delay: index * 200,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0,
              duration: 400,
              useNativeDriver: true,
            }),
          ])
        ).start();
      });
    };
    animateDots();
  }, []);

  // Progress timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedTime((prev) => {
        const next = prev + 1;
        const newProgress = Math.min((next / ESTIMATED_TIME) * 100, 95);
        setProgress(newProgress);

        Animated.timing(progressAnim, {
          toValue: newProgress / 100,
          duration: 1000,
          useNativeDriver: false,
        }).start();

        // Update status text based on progress
        if (newProgress < 15) {
          setStatusText('Initializing AI model...');
        } else if (newProgress < 30) {
          setStatusText('Analyzing your selfies...');
        } else if (newProgress < 50) {
          setStatusText('Generating base portraits...');
        } else if (newProgress < 70) {
          setStatusText('Applying style enhancements...');
        } else if (newProgress < 85) {
          setStatusText('Refining details...');
        } else {
          setStatusText('Finalizing your photos...');
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Poll for completion
  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 1;

    const pollStatus = async () => {
      try {
        const generation = await getGeneration(generationId);

        if (generation.status === 'succeeded') {
          setProgress(100);
          setStatusText('Done!');
          setTimeout(() => {
            navigation.replace('Results', {
              generationId: generation.id,
              outputUrls: generation.output_urls,
              style,
            });
          }, 500);
          return;
        }

        if (generation.status === 'failed') {
          if (retryCount < maxRetries) {
            retryCount++;
            setStatusText('Retrying generation...');
            return;
          }
          navigation.replace('Error', {
            message:
              'Generation failed after retrying. You will not be charged. Please try again later.',
          });
          return;
        }
      } catch (error) {
        console.error('Poll error:', error);
      }
    };

    const interval = setInterval(pollStatus, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [generationId, navigation, style]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const remainingTime = Math.max(0, ESTIMATED_TIME - elapsedTime);
  const minutes = Math.floor(remainingTime / 60);
  const seconds = remainingTime % 60;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.content}>
        <Animated.View
          style={[
            styles.iconContainer,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <Animated.Text
            style={[
              styles.mainIcon,
              { transform: [{ rotate: spin }] },
            ]}
          >
            ✨
          </Animated.Text>
        </Animated.View>

        <Text style={styles.title}>Your photos are being generated</Text>

        <View style={styles.dotsContainer}>
          {dotAnims.map((anim, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                {
                  opacity: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1],
                  }),
                  transform: [
                    {
                      scale: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.3],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>

        <Text style={styles.statusText}>{statusText}</Text>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>{Math.round(progress)}%</Text>
        </View>

        <Text style={styles.timeEstimate}>
          Estimated time remaining:{' '}
          {minutes > 0 ? `${minutes}m ` : ''}
          {seconds}s
        </Text>

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>{style.icon}</Text>
          <Text style={styles.infoText}>
            Generating {style.title} style photos
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Please don't close the app while generating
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
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.accent + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  mainIcon: {
    fontSize: 56,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.lg,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.accent,
  },
  statusText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.accentLight,
    marginBottom: SPACING.xl,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.card,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 4,
  },
  progressText: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.white,
    width: 40,
  },
  timeEstimate: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: SPACING.sm,
  },
  infoIcon: {
    fontSize: 24,
  },
  infoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  footer: {
    paddingBottom: SPACING.xxl,
    alignItems: 'center',
  },
  footerText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
});
