import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';
import { useAuth } from '../hooks/useAuth';
import { getUserProfile } from '../lib/supabase';

const { width } = Dimensions.get('window');
const PHOTO_SIZE = (width - SPACING.lg * 2 - SPACING.sm * 2) / 3;
const MIN_PHOTOS = 5;
const MAX_PHOTOS = 10;

export default function UploadScreen({ navigation }) {
  const { user } = useAuth();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [credits, setCredits] = useState(null);

  useEffect(() => {
    if (user) {
      getUserProfile(user.id)
        .then((profile) => setCredits(profile.credits))
        .catch(() => setCredits(null));
    }
  }, [user]);

  const pickImages = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'FanShot needs access to your photo library to select reference photos.'
      );
      return;
    }

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      Alert.alert('Maximum Reached', `You can upload up to ${MAX_PHOTOS} photos.`);
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.8,
        aspect: [1, 1],
      });

      if (!result.canceled && result.assets) {
        const newPhotos = result.assets.map((asset) => ({
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          id: asset.uri,
        }));

        setPhotos((prev) => {
          const combined = [...prev, ...newPhotos];
          return combined.slice(0, MAX_PHOTOS);
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick images. Please try again.');
    }
  };

  const removePhoto = useCallback((id) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleContinue = () => {
    if (photos.length < MIN_PHOTOS) {
      Alert.alert(
        'More Photos Needed',
        `Please upload at least ${MIN_PHOTOS} reference photos for best results. You have ${photos.length}.`
      );
      return;
    }

    navigation.navigate('StylePicker', { photos });
  };

  const renderPhoto = ({ item }) => (
    <View style={styles.photoContainer}>
      <Image source={{ uri: item.uri }} style={styles.photo} />
      <TouchableOpacity
        style={styles.removeButton}
        onPress={() => removePhoto(item.id)}
      >
        <Text style={styles.removeText}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  const renderAddButton = () => {
    if (photos.length >= MAX_PHOTOS) return null;
    return (
      <TouchableOpacity style={styles.addButton} onPress={pickImages}>
        <Text style={styles.addIcon}>+</Text>
        <Text style={styles.addText}>Add</Text>
      </TouchableOpacity>
    );
  };

  const photoCount = photos.length;
  const isReady = photoCount >= MIN_PHOTOS;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Upload Reference Photos</Text>
          {credits !== null && (
            <View style={styles.creditsBadge}>
              <Text style={styles.creditsIcon}>💎</Text>
              <Text style={styles.creditsText}>{credits} credits</Text>
            </View>
          )}
        </View>
        <Text style={styles.subtitle}>
          Select {MIN_PHOTOS}-{MAX_PHOTOS} clear photos for best AI generation results
        </Text>
      </View>

      <View style={styles.counter}>
        <Text style={[styles.counterText, isReady && styles.counterReady]}>
          {photoCount} / {MAX_PHOTOS} photos
        </Text>
        {!isReady && (
          <Text style={styles.counterHint}>
            Need at least {MIN_PHOTOS - photoCount} more
          </Text>
        )}
      </View>

      <View style={styles.gridContainer}>
        {photos.length === 0 ? (
          <TouchableOpacity style={styles.emptyState} onPress={pickImages}>
            <Text style={styles.emptyIcon}>📷</Text>
            <Text style={styles.emptyTitle}>Tap to select photos</Text>
            <Text style={styles.emptySubtitle}>
              Choose clear, well-lit photos that show your best angles
            </Text>
          </TouchableOpacity>
        ) : (
          <FlatList
            data={[...photos, { id: 'add-button', isAddButton: true }]}
            renderItem={({ item }) =>
              item.isAddButton ? renderAddButton() : renderPhoto({ item })
            }
            keyExtractor={(item) => item.id}
            numColumns={3}
            columnWrapperStyle={styles.row}
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <View style={styles.tips}>
        <Text style={styles.tipsTitle}>Tips for creator content:</Text>
        <Text style={styles.tipText}>• Use well-lit, high-quality photos</Text>
        <Text style={styles.tipText}>• Include a mix of angles and poses</Text>
        <Text style={styles.tipText}>• Avoid heavy filters or group shots</Text>
        <Text style={styles.tipText}>• Photos with clear backgrounds work best</Text>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.continueButton, !isReady && styles.buttonDisabled]}
          onPress={handleContinue}
          disabled={!isReady || loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.dark} />
          ) : (
            <Text style={styles.continueText}>
              Choose Style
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
    marginBottom: SPACING.md,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
    flex: 1,
  },
  creditsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent + '20',
    borderRadius: 12,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.accent + '40',
    gap: 4,
  },
  creditsIcon: {
    fontSize: 14,
  },
  creditsText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.accent,
  },
  subtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  counter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  counterText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.warning,
  },
  counterReady: {
    color: COLORS.success,
  },
  counterHint: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
  },
  gridContainer: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.cardBorder,
    padding: SPACING.xl,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.white,
    marginBottom: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  row: {
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  grid: {
    paddingBottom: SPACING.md,
  },
  photoContainer: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: 12,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  removeButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,59,48,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: FONTS.weights.bold,
  },
  addButton: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addIcon: {
    fontSize: 28,
    color: COLORS.accent,
    fontWeight: FONTS.weights.bold,
  },
  addText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  tips: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  tipsTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  tipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  footer: {
    paddingBottom: SPACING.xl,
  },
  continueButton: {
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
  continueText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.dark,
  },
});
