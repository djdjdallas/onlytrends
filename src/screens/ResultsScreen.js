import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  TouchableOpacity,
  Dimensions,
  Alert,
  Animated,
  StatusBar,
} from 'react-native';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';
import { FREE_PHOTOS, PRICE, TOTAL_PHOTOS } from '../constants/styles';

const { width } = Dimensions.get('window');
const PHOTO_SIZE = (width - SPACING.lg * 2 - SPACING.sm * 2) / 3;

export default function ResultsScreen({ navigation, route }) {
  const { generationId, outputUrls = [], style } = route.params;
  const [unlocked, setUnlocked] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const fadeAnims = useRef(
    outputUrls.map(() => new Animated.Value(0))
  ).current;

  useEffect(() => {
    outputUrls.forEach((_, index) => {
      Animated.timing(fadeAnims[index], {
        toValue: 1,
        duration: 400,
        delay: index * 50,
        useNativeDriver: true,
      }).start();
    });
  }, []);

  const isPhotoLocked = (index) => {
    if (unlocked) return false;
    return index >= FREE_PHOTOS;
  };

  const handlePhotoPress = (photo, index) => {
    if (isPhotoLocked(index)) {
      handleUnlock();
      return;
    }
    setSelectedPhoto(photo);
  };

  const handleUnlock = () => {
    navigation.navigate('Payment', {
      generationId,
      onSuccess: () => setUnlocked(true),
    });
  };

  const handleDownload = () => {
    const availablePhotos = unlocked
      ? outputUrls
      : outputUrls.slice(0, FREE_PHOTOS);

    navigation.navigate('Download', {
      photos: availablePhotos,
      style,
    });
  };

  const renderPhoto = ({ item, index }) => {
    const locked = isPhotoLocked(index);

    return (
      <Animated.View
        style={{
          opacity: fadeAnims[index] || 1,
        }}
      >
        <TouchableOpacity
          style={styles.photoContainer}
          onPress={() => handlePhotoPress(item, index)}
          activeOpacity={0.7}
        >
          <Image
            source={{ uri: item }}
            style={[styles.photo, locked && styles.photoLocked]}
            blurRadius={locked ? 15 : 0}
          />
          {locked && (
            <View style={styles.lockOverlay}>
              <Text style={styles.lockIcon}>🔒</Text>
            </View>
          )}
          {!locked && index < FREE_PHOTOS && !unlocked && (
            <View style={styles.freeBadge}>
              <Text style={styles.freeText}>FREE</Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const unlockedCount = unlocked ? outputUrls.length : FREE_PHOTOS;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.title}>Your AI Photos</Text>
        <Text style={styles.subtitle}>
          {unlockedCount} of {outputUrls.length} photos available
        </Text>
      </View>

      {!unlocked && (
        <TouchableOpacity style={styles.unlockBanner} onPress={handleUnlock}>
          <View style={styles.unlockContent}>
            <Text style={styles.unlockIcon}>✨</Text>
            <View style={styles.unlockTextContainer}>
              <Text style={styles.unlockTitle}>Unlock All {outputUrls.length} Photos</Text>
              <Text style={styles.unlockPrice}>
                One-time payment of ${PRICE}
              </Text>
            </View>
          </View>
          <Text style={styles.unlockArrow}>→</Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={outputUrls}
        renderItem={renderPhoto}
        keyExtractor={(item, index) => `photo-${index}`}
        numColumns={3}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
      />

      {/* Full-size photo modal */}
      {selectedPhoto && (
        <TouchableOpacity
          style={styles.modal}
          activeOpacity={1}
          onPress={() => setSelectedPhoto(null)}
        >
          <Image
            source={{ uri: selectedPhoto }}
            style={styles.fullPhoto}
            resizeMode="contain"
          />
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedPhoto(null)}
          >
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.downloadButton}
          onPress={handleDownload}
          activeOpacity={0.8}
        >
          <Text style={styles.downloadText}>
            Save {unlocked ? 'All' : 'Free'} Photos 📥
          </Text>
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
  title: {
    fontSize: FONTS.sizes.xl,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  unlockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.accent + '20',
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.accent + '40',
  },
  unlockContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  unlockIcon: {
    fontSize: 28,
    marginRight: SPACING.sm,
  },
  unlockTextContainer: {
    flex: 1,
  },
  unlockTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
  },
  unlockPrice: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.accentLight,
    marginTop: 2,
  },
  unlockArrow: {
    fontSize: FONTS.sizes.xl,
    color: COLORS.accent,
    fontWeight: FONTS.weights.bold,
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
  photoLocked: {
    opacity: 0.6,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  lockIcon: {
    fontSize: 24,
  },
  freeBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: COLORS.success,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  freeText: {
    fontSize: 10,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
  },
  modal: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  fullPhoto: {
    width: width - SPACING.lg * 2,
    height: width - SPACING.lg * 2,
    borderRadius: 12,
  },
  closeButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: FONTS.weights.bold,
  },
  footer: {
    paddingBottom: SPACING.xl,
  },
  downloadButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    ...SHADOWS.button,
  },
  downloadText: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.white,
  },
});
