import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';
import { STYLES } from '../constants/styles';
import { useAuth } from '../hooks/useAuth';
import { uploadImage, createGeneration, startGeneration } from '../lib/supabase';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - SPACING.lg * 2 - SPACING.md) / 2;

export default function StylePickerScreen({ navigation, route }) {
  const { photos } = route.params;
  const { user } = useAuth();
  const [selectedStyle, setSelectedStyle] = useState(null);
  const [loading, setLoading] = useState(false);
  const cardAnims = useRef(STYLES.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    STYLES.forEach((_, index) => {
      Animated.spring(cardAnims[index], {
        toValue: 1,
        delay: index * 100,
        useNativeDriver: true,
        tension: 80,
        friction: 12,
      }).start();
    });
  }, []);

  const handleGenerate = async () => {
    if (!selectedStyle) {
      Alert.alert('Select a Style', 'Please choose a style for your photos.');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Please sign in to continue.');
      return;
    }

    setLoading(true);
    try {
      // Upload photos to Supabase storage
      const uploadPromises = photos.map((photo, index) => {
        const fileName = `selfie_${Date.now()}_${index}.jpg`;
        return uploadImage(user.id, photo.uri, fileName);
      });
      const inputUrls = await Promise.all(uploadPromises);

      // Create generation record
      const generation = await createGeneration(
        user.id,
        selectedStyle.id,
        inputUrls
      );

      // Trigger Edge Function
      await startGeneration(generation.id);

      // Navigate to processing screen
      navigation.navigate('Processing', {
        generationId: generation.id,
        style: selectedStyle,
      });
    } catch (error) {
      Alert.alert(
        'Upload Failed',
        'Failed to upload your photos. Please try again.'
      );
      console.error('Generation error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.title}>Choose Your Style</Text>
        <Text style={styles.subtitle}>
          Select a style and we'll generate 20 professional photos
        </Text>
      </View>

      <View style={styles.grid}>
        {STYLES.map((style, index) => {
          const isSelected = selectedStyle?.id === style.id;
          return (
            <Animated.View
              key={style.id}
              style={{
                opacity: cardAnims[index],
                transform: [
                  {
                    scale: cardAnims[index].interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.8, 1],
                    }),
                  },
                ],
              }}
            >
              <TouchableOpacity
                style={[
                  styles.card,
                  isSelected && {
                    borderColor: style.color,
                    borderWidth: 2,
                  },
                ]}
                onPress={() => setSelectedStyle(style)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.iconContainer,
                    { backgroundColor: style.color + '20' },
                  ]}
                >
                  <Text style={styles.icon}>{style.icon}</Text>
                </View>
                <Text style={styles.cardTitle}>{style.title}</Text>
                <Text style={styles.cardDescription}>{style.description}</Text>
                {isSelected && (
                  <View
                    style={[
                      styles.selectedBadge,
                      { backgroundColor: style.color },
                    ]}
                  >
                    <Text style={styles.selectedText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            </Animated.View>
          );
        })}
      </View>

      <View style={styles.photoCount}>
        <Text style={styles.photoCountText}>
          {photos.length} selfies selected
        </Text>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.generateButton,
            (!selectedStyle || loading) && styles.buttonDisabled,
          ]}
          onPress={handleGenerate}
          disabled={!selectedStyle || loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={COLORS.white} />
              <Text style={styles.generateText}> Uploading...</Text>
            </View>
          ) : (
            <Text style={styles.generateText}>
              Generate Photos ✨
            </Text>
          )}
        </TouchableOpacity>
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
  header: {
    paddingTop: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    justifyContent: 'space-between',
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    ...SHADOWS.card,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  icon: {
    fontSize: 28,
  },
  cardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  cardDescription: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  selectedBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: FONTS.weights.bold,
  },
  photoCount: {
    alignItems: 'center',
    marginTop: SPACING.xl,
  },
  photoCountText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: SPACING.xl,
  },
  generateButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    ...SHADOWS.button,
  },
  buttonDisabled: {
    backgroundColor: COLORS.textMuted,
    shadowOpacity: 0,
  },
  generateText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
