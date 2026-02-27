import React, { useState } from 'react';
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
import { PLATFORMS } from '../constants/styles';
import { useAuth } from '../hooks/useAuth';
import { uploadImage, createGeneration, startGeneration } from '../lib/supabase';

export default function PlatformPickerScreen({ navigation, route }) {
  const { photos, selectedStyle } = route.params;
  const { user } = useAuth();
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');

  const handleGenerate = async () => {
    if (!selectedPlatform) {
      Alert.alert('Select a Platform', 'Please choose a platform for your content.');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Please sign in to continue.');
      return;
    }

    setLoading(true);
    try {
      // Upload photos to Supabase storage
      setUploadStatus('Uploading photos...');
      const uploadPromises = photos.map((photo, index) => {
        const fileName = `reference_${Date.now()}_${index}.jpg`;
        return uploadImage(user.id, photo.uri, fileName);
      });
      const inputUrls = await Promise.all(uploadPromises);

      // Create generation record with style AND platform
      setUploadStatus('Creating generation...');
      const generation = await createGeneration(
        user.id,
        selectedStyle.id,
        selectedPlatform.id,
        inputUrls
      );

      // Trigger Edge Function
      setUploadStatus('Starting AI generation...');
      await startGeneration(generation.id);

      // Navigate to processing screen
      navigation.navigate('Processing', {
        generationId: generation.id,
        style: selectedStyle,
        platform: selectedPlatform,
      });
    } catch (error) {
      Alert.alert(
        'Upload Failed',
        'Failed to upload your photos. Please try again.'
      );
      console.error('Generation error:', error);
    } finally {
      setLoading(false);
      setUploadStatus('');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.title}>Choose Your Platform</Text>
        <Text style={styles.subtitle}>
          We'll optimize captions and crops for your platform
        </Text>
      </View>

      <View style={styles.styleInfo}>
        <Text style={styles.styleInfoIcon}>{selectedStyle.icon}</Text>
        <Text style={styles.styleInfoText}>
          {selectedStyle.title} style selected
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.platformList}>
          {PLATFORMS.map((platform) => {
            const isSelected = selectedPlatform?.id === platform.id;
            return (
              <TouchableOpacity
                key={platform.id}
                style={[
                  styles.platformCard,
                  isSelected && {
                    borderColor: platform.color,
                    borderWidth: 2,
                    backgroundColor: platform.color + '10',
                  },
                ]}
                onPress={() => setSelectedPlatform(platform)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.platformIconContainer,
                    { backgroundColor: platform.color + '20' },
                  ]}
                >
                  <Text style={styles.platformIcon}>{platform.icon}</Text>
                </View>
                <View style={styles.platformTextContainer}>
                  <Text style={styles.platformName}>{platform.name}</Text>
                </View>
                {isSelected && (
                  <View
                    style={[
                      styles.selectedIndicator,
                      { backgroundColor: platform.color },
                    ]}
                  >
                    <Text style={styles.selectedCheck}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {loading && uploadStatus ? (
          <View style={styles.uploadStatusContainer}>
            <ActivityIndicator color={COLORS.accent} size="small" />
            <Text style={styles.uploadStatusText}>{uploadStatus}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[
            styles.generateButton,
            (!selectedPlatform || loading) && styles.buttonDisabled,
          ]}
          onPress={handleGenerate}
          disabled={!selectedPlatform || loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={COLORS.dark} />
              <Text style={styles.generateText}> Uploading...</Text>
            </View>
          ) : (
            <Text style={styles.generateText}>Generate Content</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.photoCountText}>
          {photos.length} reference photos ready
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
  header: {
    paddingTop: SPACING.lg,
    marginBottom: SPACING.md,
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
  styleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: SPACING.sm,
  },
  styleInfoIcon: {
    fontSize: 20,
  },
  styleInfoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    fontWeight: FONTS.weights.medium,
  },
  scrollContent: {
    paddingBottom: SPACING.md,
  },
  platformList: {
    gap: SPACING.sm,
  },
  platformCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  platformIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  platformIcon: {
    fontSize: 24,
  },
  platformTextContainer: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  platformName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.white,
  },
  selectedIndicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedCheck: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: FONTS.weights.bold,
  },
  footer: {
    paddingBottom: SPACING.xl,
    paddingTop: SPACING.md,
  },
  uploadStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  uploadStatusText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.accentLight,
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
    color: COLORS.dark,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoCountText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
});
