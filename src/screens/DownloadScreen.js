import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
  Image,
  Dimensions,
  StatusBar,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import { COLORS, SPACING, FONTS, SHADOWS } from '../constants/theme';
import { PLATFORM_CROPS } from '../constants/styles';

const { width } = Dimensions.get('window');
const PHOTO_SIZE = (width - SPACING.lg * 2 - SPACING.sm) / 2;

export default function DownloadScreen({ navigation, route }) {
  const { photos, style, platform } = route.params;
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(new Set());
  const [progress, setProgress] = useState(0);

  const cropInfo = platform ? PLATFORM_CROPS[platform.id || platform] : null;

  const requestPermission = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'FanShot needs permission to save content to your camera roll.'
      );
      return false;
    }
    return true;
  };

  const downloadSinglePhoto = async (url, index) => {
    try {
      const fileUri =
        FileSystem.documentDirectory + `fanshot_${style.id}_${index}.jpg`;

      const downloadResult = await FileSystem.downloadAsync(url, fileUri);
      await MediaLibrary.saveToLibraryAsync(downloadResult.uri);

      setDownloaded((prev) => new Set([...prev, index]));
      return true;
    } catch (error) {
      console.error(`Failed to download photo ${index}:`, error);
      return false;
    }
  };

  const downloadAll = async () => {
    const hasPermission = await requestPermission();
    if (!hasPermission) return;

    setDownloading(true);
    setProgress(0);

    let successCount = 0;
    for (let i = 0; i < photos.length; i++) {
      const success = await downloadSinglePhoto(photos[i], i);
      if (success) successCount++;
      setProgress(((i + 1) / photos.length) * 100);
    }

    setDownloading(false);

    if (successCount === photos.length) {
      Alert.alert(
        'Download Complete!',
        `All ${successCount} images have been saved to your camera roll.`,
        [{ text: 'Done', onPress: () => navigation.popToTop() }]
      );
    } else {
      Alert.alert(
        'Partially Downloaded',
        `${successCount} of ${photos.length} images were saved. Some failed — please try again.`
      );
    }
  };

  const renderPhoto = ({ item, index }) => (
    <View style={styles.photoContainer}>
      <Image source={{ uri: item }} style={styles.photo} />
      {downloaded.has(index) && (
        <View style={styles.downloadedBadge}>
          <Text style={styles.downloadedIcon}>✓</Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.title}>Save Your Content</Text>
        <Text style={styles.subtitle}>
          {photos.length} images ready to download
        </Text>
      </View>

      {cropInfo && (
        <View style={styles.cropInfo}>
          <Text style={styles.cropIcon}>{platform?.icon || '📐'}</Text>
          <Text style={styles.cropText}>
            Optimized for {platform?.name || 'your platform'} ({cropInfo.label} — {cropInfo.width}x{cropInfo.height})
          </Text>
        </View>
      )}

      <FlatList
        data={photos}
        renderItem={renderPhoto}
        keyExtractor={(_, index) => `dl-${index}`}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
      />

      {downloading && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>
            Saving... {Math.round(progress)}%
          </Text>
        </View>
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.downloadButton, downloading && styles.buttonDisabled]}
          onPress={downloadAll}
          disabled={downloading}
          activeOpacity={0.8}
        >
          {downloading ? (
            <ActivityIndicator color={COLORS.dark} />
          ) : (
            <Text style={styles.downloadText}>Save All to Camera Roll</Text>
          )}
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
  cropInfo: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card,
    borderRadius: 12, padding: SPACING.sm + 4, marginBottom: SPACING.md,
    borderWidth: 1, borderColor: COLORS.cardBorder, gap: SPACING.sm,
  },
  cropIcon: { fontSize: 20 },
  cropText: { fontSize: FONTS.sizes.xs, color: COLORS.textSecondary, flex: 1 },
  row: { gap: SPACING.sm, marginBottom: SPACING.sm },
  grid: { paddingBottom: SPACING.md },
  photoContainer: { width: PHOTO_SIZE, height: PHOTO_SIZE, borderRadius: 12, overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
  downloadedBadge: {
    position: 'absolute', bottom: 8, right: 8, width: 28, height: 28,
    borderRadius: 14, backgroundColor: COLORS.success, justifyContent: 'center', alignItems: 'center',
  },
  downloadedIcon: { color: COLORS.dark, fontSize: 16, fontWeight: FONTS.weights.bold },
  progressContainer: { marginBottom: SPACING.md },
  progressBar: { height: 6, backgroundColor: COLORS.card, borderRadius: 3, overflow: 'hidden', marginBottom: SPACING.sm },
  progressFill: { height: '100%', backgroundColor: COLORS.accent, borderRadius: 3 },
  progressText: { fontSize: FONTS.sizes.sm, color: COLORS.textSecondary, textAlign: 'center' },
  footer: { paddingBottom: SPACING.xl },
  downloadButton: { backgroundColor: COLORS.accent, borderRadius: 16, paddingVertical: SPACING.md, alignItems: 'center', ...SHADOWS.button },
  buttonDisabled: { opacity: 0.6 },
  downloadText: { fontSize: FONTS.sizes.md, fontWeight: FONTS.weights.bold, color: COLORS.dark },
});
