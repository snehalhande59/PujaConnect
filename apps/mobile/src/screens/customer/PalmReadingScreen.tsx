import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppLanguageCode } from '../../i18n/translations';
import { BirthDateCalendarModal } from '../../components/common/BirthDateTimePickers';

interface PalmReadingScreenProps {
  onBack: () => void;
  onBookPuja?: () => void;
}

export const PalmReadingScreen: React.FC<PalmReadingScreenProps> = ({ onBack, onBookPuja }) => {
  const { user } = useAuth();
  const { language } = useLanguage();

  const defaultName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  const [fullName, setFullName] = useState(defaultName);
  const [birthDate, setBirthDate] = useState('1995-09-25');
  const [selectedLang, setSelectedLang] = useState<AppLanguageCode>(language || 'en');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [leftPhoto, setLeftPhoto] = useState<{ uri: string; base64: string } | null>(null);
  const [rightPhoto, setRightPhoto] = useState<{ uri: string; base64: string } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<any | null>(null);

  const pickHandPhoto = async (hand: 'left' | 'right', source: 'camera' | 'gallery') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Camera Permission', 'Please allow camera permission to capture your palm photo.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          base64: true,
        });
        if (!res.canceled && res.assets?.[0]?.base64) {
          const asset = res.assets[0];
          if (hand === 'left') setLeftPhoto({ uri: asset.uri, base64: asset.base64! });
          else setRightPhoto({ uri: asset.uri, base64: asset.base64! });
          setError(null);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Gallery Permission', 'Please allow photo library permission to upload your palm photo.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          base64: true,
        });
        if (!res.canceled && res.assets?.[0]?.base64) {
          const asset = res.assets[0];
          if (hand === 'left') setLeftPhoto({ uri: asset.uri, base64: asset.base64! });
          else setRightPhoto({ uri: asset.uri, base64: asset.base64! });
          setError(null);
        }
      }
    } catch (e: any) {
      setError(e?.message || 'Could not load palm image.');
    }
  };

  const handleAnalyze = async () => {
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your Full Name.');
      return;
    }
    if (!leftPhoto?.base64 || !rightPhoto?.base64) {
      setError('Please upload both Left Hand and Right Hand palm photos.');
      return;
    }
    try {
      setLoading(true);
      const res = await api.analyzePalmReading({
        fullName: fullName.trim(),
        birthDate,
        language: selectedLang,
        leftImageBase64: leftPhoto.base64,
        rightImageBase64: rightPhoto.base64,
      });
      if (res?.qualityStatus === 'INSUFFICIENT_QUALITY') {
        setError(res.qualityMessage || 'Image quality is insufficient. Please upload clearer palm photos.');
        setReading(null);
      } else {
        setReading(res);
      }
    } catch (e: any) {
      setError(e?.message || 'Unable to analyze palm photos right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Read Your Palm</Text>
          <Text style={styles.headerSub}>Both Hands Vedic Life Insights • Private & Secure</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Read Your Palm</Text>
          <Text style={styles.heroSub}>Both Hands Vedic Life Insights</Text>
          <View style={styles.privacyBadge}>
            <Ionicons name="shield-checkmark" size={14} color="#D1FAE5" />
            <Text style={styles.privacyText}>Private and Secure Palm Reading</Text>
          </View>
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} placeholder="Enter your full name" value={fullName} onChangeText={setFullName} />

          <Text style={styles.label}>Date of Birth *</Text>
          <TouchableOpacity style={styles.pickerBtn} onPress={() => setShowDatePicker(true)}>
            <Ionicons name="calendar-outline" size={16} color={colors.primary} />
            <Text style={styles.pickerText}>{birthDate}</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Language Selection *</Text>
          <View style={styles.langRow}>
            {[
              { code: 'en' as AppLanguageCode, label: 'English' },
              { code: 'hi' as AppLanguageCode, label: 'हिन्दी' },
              { code: 'mr' as AppLanguageCode, label: 'मराठी' },
              { code: 'gu' as AppLanguageCode, label: 'ગુજરાતી' },
            ].map((l) => (
              <TouchableOpacity
                key={l.code}
                style={[styles.langChip, selectedLang === l.code && styles.langChipActive]}
                onPress={() => setSelectedLang(l.code)}
              >
                <Text style={[styles.langChipText, selectedLang === l.code && styles.langChipTextActive]}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Left Hand Upload */}
          <Text style={styles.label}>Upload Left Hand Palm Photo *</Text>
          <View style={styles.photoBox}>
            {leftPhoto ? (
              <Image source={{ uri: leftPhoto.uri }} style={styles.previewImg} />
            ) : (
              <Text style={styles.photoHint}>No Left Hand photo selected</Text>
            )}
            <View style={styles.photoActions}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => pickHandPhoto('left', 'camera')}>
                <Ionicons name="camera" size={16} color={colors.primary} />
                <Text style={styles.actionBtnText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => pickHandPhoto('left', 'gallery')}>
                <Ionicons name="images" size={16} color={colors.primary} />
                <Text style={styles.actionBtnText}>Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Right Hand Upload */}
          <Text style={styles.label}>Upload Right Hand Palm Photo *</Text>
          <View style={styles.photoBox}>
            {rightPhoto ? (
              <Image source={{ uri: rightPhoto.uri }} style={styles.previewImg} />
            ) : (
              <Text style={styles.photoHint}>No Right Hand photo selected</Text>
            )}
            <View style={styles.photoActions}>
              <TouchableOpacity style={styles.actionBtn} onPress={() => pickHandPhoto('right', 'camera')}>
                <Ionicons name="camera" size={16} color={colors.primary} />
                <Text style={styles.actionBtnText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtn} onPress={() => pickHandPhoto('right', 'gallery')}>
                <Ionicons name="images" size={16} color={colors.primary} />
                <Text style={styles.actionBtnText}>Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleAnalyze} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.textWhite} />
          ) : (
            <>
              <Ionicons name="hand-left" size={18} color={colors.textWhite} />
              <Text style={styles.submitText}>Calculate Palm Reading</Text>
            </>
          )}
        </TouchableOpacity>

        {reading && reading.insights && (
          <View style={styles.resultCard}>
            <Text style={styles.resultHeading}>What Your Palm Reveals</Text>
            {reading.extractedFeatures && (
              <View style={styles.featureBox}>
                <Text style={styles.featureText}>Heart Line: {reading.extractedFeatures.heartLine}</Text>
                <Text style={styles.featureText}>Head Line: {reading.extractedFeatures.headLine}</Text>
                <Text style={styles.featureText}>Life Line: {reading.extractedFeatures.lifeLine}</Text>
                <Text style={styles.featureText}>Fate Line: {reading.extractedFeatures.fateLine}</Text>
                <Text style={styles.featureText}>Dominant Mounts: {reading.extractedFeatures.dominantMount}</Text>
              </View>
            )}
            {reading.insights.map((item: any) => (
              <View key={item.key} style={styles.insightItem}>
                <Text style={styles.insightTitle}>{item.title}</Text>
                <Text style={styles.insightBody}>{item.summary}</Text>
              </View>
            ))}
            <Text style={styles.disclaimer}>{reading.disclaimer}</Text>
            {onBookPuja && (
              <TouchableOpacity
                style={{
                  backgroundColor: colors.primary,
                  borderRadius: 12,
                  paddingVertical: 14,
                  alignItems: 'center',
                  marginTop: 12,
                }}
                onPress={onBookPuja}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>
                  Book Suggested Puja / Pandit →
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      <BirthDateCalendarModal
        visible={showDatePicker}
        value={birthDate}
        onClose={() => setShowDatePicker(false)}
        onSelect={(val) => {
          setBirthDate(val);
          setShowDatePicker(false);
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { marginRight: 12, padding: 6 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  headerSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  heroCard: { backgroundColor: '#4A0E17', borderRadius: 16, padding: 18, marginBottom: 14 },
  heroTitle: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  heroSub: { fontSize: 13, color: '#FDE68A', marginTop: 4 },
  privacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  privacyText: { fontSize: 11, fontWeight: '700', color: '#D1FAE5' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    gap: 8,
  },
  errorText: { flex: 1, fontSize: 13, color: colors.error },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 4, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: '#FFFDF8',
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#FFFDF8',
  },
  pickerText: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFDF8',
  },
  langChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  langChipText: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
  langChipTextActive: { color: colors.textWhite },
  photoBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#FFFDF8',
  },
  photoHint: { fontSize: 12, color: colors.textSecondary, marginBottom: 8 },
  previewImg: { width: 120, height: 120, borderRadius: 10, marginBottom: 10 },
  photoActions: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: '#FFF5F5',
  },
  actionBtnText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 16,
  },
  submitText: { color: colors.textWhite, fontSize: 15, fontWeight: '800' },
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8D5B7',
  },
  resultHeading: { fontSize: 19, fontWeight: '900', color: colors.primary, marginBottom: 10 },
  featureBox: { backgroundColor: '#FDF8EE', padding: 10, borderRadius: 10, marginBottom: 12 },
  featureText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600', marginBottom: 2 },
  insightItem: { marginBottom: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#F3EFE6' },
  insightTitle: { fontSize: 14, fontWeight: '800', color: colors.textPrimary, marginBottom: 3 },
  insightBody: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  disclaimer: { fontSize: 11, color: colors.textSecondary, fontStyle: 'italic', marginTop: 8 },
});
