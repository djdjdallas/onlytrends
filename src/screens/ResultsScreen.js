import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  TouchableOpacity,
  Dimensions,
  Animated,
  StatusBar,
  ScrollView,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';
import { FREE_CREDITS, TOTAL_PHOTOS } from '../constants/styles';
import { generateCaptions, getUserProfile, deductCredits } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

const { width } = Dimensions.get('window');
const PHOTO_SIZE = (width - SPACING.lg * 2 - SPACING.sm * 2) / 3;

export default function ResultsScreen({ navigation, route }) {
  const { generationId, outputUrls = [], style, platform, captions: initialCaptions = [] } = route.params;
  const { user } = useAuth();
  const [credits, setCredits] = useState(null);
  const [captions, setCaptions] = useState(initialCaptions);
  const [captionsLoading, setCaptionsLoading] = useState(initialCaptions.length === 0);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const fadeAnims = useRef(outputUrls.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    outputUrls.forEach((_, index) => {
      Animated.timing(fadeAnims[index], {
        toValue: 1, duration: 400, delay: index * 50, useNativeDriver: true,
      }).start();
    });
  }, []);

  useEffect(() => {
    if (user) {
      getUserProfile(user.id).then((p) => setCredits(p?.credits ?? 0));
    }
  }, [user]);

  useEffect(() => {
    if (initialCaptions.length === 0 && generationId && platform) {
      setCaptionsLoading(true);
      generateCaptions(generationId, platform.id || platform)
        .then((data) => {
          if (data?.captions) setCaptions(data.captions);
        })
        .catch(() => {
          setCaptions([
            'New content just dropped... link in bio 🔥',
            'The things I share with my subscribers... 👀',
            'Exclusive content waiting for you ✨',
          ]);
        })
        .finally(() => setCaptionsLoading(false));
    }
  }, [generationId, platform]);

  const isPhotoLocked = (index) => {
    if (credits === null) return index >= FREE_CREDITS;
    return index >= credits && index >= FREE_CREDITS;
  };

  const handlePhotoPress = (photo, index) => {
    if (isPhotoLocked(index)) {
      navigation.navigate('Payment');
      return;
    }
    setSelectedPhoto(photo);
  };

  const handleCopyCaption = async (caption, index) => {
    await Clipboard.setStringAsync(caption);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleDownload = () => {
    const available = credits !== null ? Math.max(credits, FREE_CREDITS) : FREE_CREDITS;
    const availablePhotos = outputUrls.slice(0, available);
    navigation.navigate('Download', {
      photos: availablePhotos,
      style,
      platform,
    });
  };

  const renderPhoto = ({ item, index }) => {
    const locked = isPhotoLocked(index);

    return (
      <Animated.View style={{ opacity: fadeAnims[index] || 1 }}>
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
          {!locked && index < FREE_CREDITS && (
            <View style={styles.freeBadge}>
              <Text style={styles.freeText}>FREE</Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Your Content</Text>
          <Text style={styles.subtitle}>
            {outputUrls.length} images generated
          </Text>
        </View>

        {credits !== null && credits < outputUrls.length && (
          <TouchableOpacity
            style={styles.unlockBanner}
            onPress={() => navigation.navigate('Payment')}
          >
            <View style={styles.unlockContent}>
              <Text style={styles.unlockIcon}>✨</Text>
              <View style={styles.unlockTextContainer}>
                <Text style={styles.unlockTitle}>Need more credits?</Text>
                <Text style={styles.unlockPrice}>
                  {credits} credits remaining — buy more to unlock all photos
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
          scrollEnabled={false}
        />

        {/* Captions Section */}
        <View style={styles.captionsSection}>
          <View style={styles.captionsHeader}>
            <Text style={styles.captionsTitle}>AI Captions</Text>
            {platform && (
              <View style={[styles.platformBadge, { backgroundColor: (platform.color || '#c9a96e') + '20' }]}>
                <Text style={[styles.platformBadgeText, { color: platform.color || COLORS.accent }]}>
                  {platform.icon || '📝'} {platform.name || 'General'}
                </Text>
              </View>
            )}
          </View>

          {captionsLoading ? (
            <View style={styles.captionLoadingCard}>
              <Text style={styles.captionLoadingText}>Generating captions...</Text>
            </View>
          ) : (
            captions.map((caption, index) => (
              <View key={index} style={styles.captionCard}>
                <Text style={styles.captionText}>{caption}</Text>
                <TouchableOpacity
                  style={[
                    styles.copyButton,
                    copiedIndex === index && styles.copiedButton,
                  ]}
                  onPress={() => handleCopyCaption(caption, index)}
                >
                  <Text style={styles.copyButtonText}>
                    {copiedIndex === index ? 'Copied!' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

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
          <Text style={styles.downloadText}>Save Content</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.dark, paddingHorizontal: SPACING.lg },
  header: { paddingTop: SPACING.lg, marginBottom: SPACING.md },
  title: { fontSize: FONTS.sizes.xl, fontWeight: FONTS.weights.bold, color: COLORS.white, marginBottom: SPACING.xs },
  subtitle: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary },
  unlockBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.accent + '15', borderRadius: 16, padding: SPACING.md,
    marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.accent + '30',
  },
  unlockContent: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  unlockIcon: { fontSize: 28, marginRight: SPACING.sm },
  unlockTextContainer: { flex: 1 },
  unlockTitle: { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.bold, color: COLORS.white },
  unlockPrice: { fontSize: FONTS.sizes.sm, color: COLORS.accentLight, marginTop: 2 },
  unlockArrow: { fontSize: FONTS.sizes.xl, color: COLORS.accent, fontWeight: FONTS.weights.bold },
  row: { gap: SPACING.sm, marginBottom: SPACING.sm },
  grid: { paddingBottom: SPACING.md },
  photoContainer: { width: PHOTO_SIZE, height: PHOTO_SIZE, borderRadius: 12, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  photoLocked: { opacity: 0.6 },
  lockOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(13,0,16,0.4)' },
  lockIcon: { fontSize: 24 },
  freeBadge: { position: 'absolute', top: 6, left: 6, backgroundColor: COLORS.success, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  freeText: { fontSize: 10, fontWeight: FONTS.weights.bold, color: COLORS.dark },
  // Captions
  captionsSection: { marginTop: SPACING.md, marginBottom: SPACING.md },
  captionsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  captionsTitle: { fontSize: FONTS.sizes.lg, fontWeight: FONTS.weights.bold, color: COLORS.white },
  platformBadge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: 'transparent' },
  platformBadgeText: { fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.medium },
  captionLoadingCard: { backgroundColor: COLORS.card, borderRadius: 12, padding: SPACING.lg, alignItems: 'center', borderWidth: 1, borderColor: COLORS.cardBorder },
  captionLoadingText: { color: COLORS.textMuted, fontSize: FONTS.sizes.sm },
  captionCard: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: SPACING.md,
    marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.cardBorder,
  },
  captionText: { fontSize: FONTS.sizes.md, color: COLORS.textPrimary, lineHeight: 22, marginBottom: SPACING.sm },
  copyButton: {
    alignSelf: 'flex-end', backgroundColor: COLORS.accent + '20',
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6,
    borderWidth: 1, borderColor: COLORS.accent + '40',
  },
  copiedButton: { backgroundColor: COLORS.success + '20', borderColor: COLORS.success + '40' },
  copyButtonText: { fontSize: FONTS.sizes.xs, fontWeight: FONTS.weights.semibold, color: COLORS.accent },
  // Modal
  modal: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(13,0,16,0.95)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  fullPhoto: { width: width - SPACING.lg * 2, height: width - SPACING.lg * 2, borderRadius: 12 },
  closeButton: { position: 'absolute', top: 60, right: 20, width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.card, justifyContent: 'center', alignItems: 'center' },
  closeText: { color: COLORS.white, fontSize: 18, fontWeight: FONTS.weights.bold },
  // Footer
  footer: { paddingBottom: SPACING.xl },
  downloadButton: { backgroundColor: COLORS.accent, borderRadius: 16, paddingVertical: SPACING.md, alignItems: 'center', ...SHADOWS.button },
  downloadText: { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.bold, color: COLORS.dark },
});
