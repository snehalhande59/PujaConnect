import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';
import { BirthDateCalendarModal, BirthTimePickerModal } from '../../components/common/BirthDateTimePickers';

interface KundaliMatchingScreenProps {
  onBack: () => void;
  onBookPuja?: (puja?: any) => void;
}

export const KundaliMatchingScreen: React.FC<KundaliMatchingScreenProps> = ({ onBack, onBookPuja }) => {
  const [p1Name, setP1Name] = useState('');
  const [p1Date, setP1Date] = useState('1995-09-25');
  const [p1Time, setP1Time] = useState('07:15');
  const [p1Place, setP1Place] = useState('Pune');

  const [p2Name, setP2Name] = useState('');
  const [p2Date, setP2Date] = useState('1997-04-12');
  const [p2Time, setP2Time] = useState('09:30');
  const [p2Place, setP2Place] = useState('Mumbai');

  const [pickerTarget, setPickerTarget] = useState<{ person: 1 | 2; kind: 'date' | 'time' } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    api.getKundaliMatchingHistory().then((res) => {
      if (Array.isArray(res)) setHistory(res);
    }).catch(() => {});
  }, []);

  const handleCalculate = async () => {
    setError(null);
    if (!p1Name.trim() || !p1Place.trim() || !p2Name.trim() || !p2Place.trim()) {
      setError('Please enter Full Name, Date of Birth, Exact Birth Time, and Birth Place for both persons.');
      return;
    }
    try {
      setLoading(true);
      const data = await api.calculateKundaliMatching({
        person1Name: p1Name.trim(),
        person1BirthDate: p1Date,
        person1BirthTime: p1Time,
        person1BirthPlace: p1Place.trim(),
        person2Name: p2Name.trim(),
        person2BirthDate: p2Date,
        person2BirthTime: p2Time,
        person2BirthPlace: p2Place.trim(),
      });
      setResult(data);
      api.getKundaliMatchingHistory().then((res) => {
        if (Array.isArray(res)) setHistory(res);
      }).catch(() => {});
    } catch (e: any) {
      setError(e?.message || 'Unable to calculate Kundali Matching right now.');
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
          <Text style={styles.headerTitle}>Kundali Matching (Ashtakoot)</Text>
          <Text style={styles.headerSub}>Genuine 36-Guna Vedic Milan & Mangal Dosha</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Person 1 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Person 1 (Var / Bridegroom or Primary)</Text>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} placeholder="e.g. Aarav Joshi" value={p1Name} onChangeText={setP1Name} />
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Date of Birth *</Text>
              <TouchableOpacity style={styles.pickerBtn} onPress={() => setPickerTarget({ person: 1, kind: 'date' })}>
                <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                <Text style={styles.pickerText}>{p1Date}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Exact Birth Time *</Text>
              <TouchableOpacity style={styles.pickerBtn} onPress={() => setPickerTarget({ person: 1, kind: 'time' })}>
                <Ionicons name="time-outline" size={16} color={colors.primary} />
                <Text style={styles.pickerText}>{p1Time}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.label}>Birth Place *</Text>
          <TextInput style={styles.input} placeholder="e.g. Pune" value={p1Place} onChangeText={setP1Place} />
        </View>

        {/* Person 2 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Person 2 (Vadhu / Partner)</Text>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} placeholder="e.g. Ananya Deshmukh" value={p2Name} onChangeText={setP2Name} />
          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Date of Birth *</Text>
              <TouchableOpacity style={styles.pickerBtn} onPress={() => setPickerTarget({ person: 2, kind: 'date' })}>
                <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                <Text style={styles.pickerText}>{p2Date}</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Exact Birth Time *</Text>
              <TouchableOpacity style={styles.pickerBtn} onPress={() => setPickerTarget({ person: 2, kind: 'time' })}>
                <Ionicons name="time-outline" size={16} color={colors.primary} />
                <Text style={styles.pickerText}>{p2Time}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.label}>Birth Place *</Text>
          <TextInput style={styles.input} placeholder="e.g. Mumbai" value={p2Place} onChangeText={setP2Place} />
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleCalculate} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.textWhite} />
          ) : (
            <>
              <Ionicons name="sparkles" size={18} color={colors.textWhite} />
              <Text style={styles.submitText}>Calculate Ashtakoot Milan (36 Gunas)</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Result */}
        {result?.ashtakoot && (
          <View style={styles.resultCard}>
            <View style={styles.scoreBanner}>
              <Text style={styles.scoreTitle}>
                {result.ashtakoot.totalGuna} / {result.ashtakoot.maxGuna} Gunas
              </Text>
              <Text style={styles.scoreBadge}>{result.ashtakoot.compatibilityLevel}</Text>
            </View>
            <Text style={styles.summaryText}>{result.ashtakoot.compatibilitySummary}</Text>

            <View style={styles.chartPair}>
              <Text style={styles.chartMeta}>
                {result.person1Name}: {result.person1Chart?.moonSign} • {result.person1Chart?.nakshatra}
              </Text>
              <Text style={styles.chartMeta}>
                {result.person2Name}: {result.person2Chart?.moonSign} • {result.person2Chart?.nakshatra}
              </Text>
            </View>

            {(result.ashtakoot.kootas || []).map((k: any) => (
              <View key={k.name} style={styles.kootaRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.kootaName}>{k.name} ({k.person1Value} ↔ {k.person2Value})</Text>
                  <Text style={styles.kootaExp}>{k.explanation}</Text>
                </View>
                <Text style={styles.kootaPts}>{k.obtainedPoints}/{k.maxPoints}</Text>
              </View>
            ))}

            {result.ashtakoot.mangalDosha && (
              <View style={styles.mangalBox}>
                <Text style={styles.mangalTitle}>Mangal Dosha Observation</Text>
                <Text style={styles.mangalText}>{result.ashtakoot.mangalDosha.observation}</Text>
                <Text style={styles.mangalSub}>
                  {result.person1Name}: {result.ashtakoot.mangalDosha.person1Manglik} | {result.person2Name}: {result.ashtakoot.mangalDosha.person2Manglik}
                </Text>
              </View>
            )}

            {Array.isArray(result.recommendedPujas) && result.recommendedPujas.length > 0 ? (
              <View style={{ marginTop: 14 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#78350F', marginBottom: 8 }}>
                  🙏 Recommended Pujas for This Match ({result.recommendedPujas.length})
                </Text>
                {result.recommendedPujas.map((rp: any) => (
                  <View
                    key={rp.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: '#FFFBEB',
                      borderWidth: 1,
                      borderColor: '#FDE68A',
                      borderRadius: 10,
                      padding: 10,
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>{rp.title}</Text>
                      <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                        {rp.category?.name || 'Vedic Pooja'} • ₹{Number(rp.basePrice || 2100).toLocaleString('en-IN')}
                      </Text>
                    </View>
                    {onBookPuja && (
                      <TouchableOpacity
                        onPress={() => onBookPuja(rp)}
                        style={{ backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 }}
                      >
                        <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 11 }}>Book →</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              onBookPuja && (
                <TouchableOpacity
                  style={{ backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 12 }}
                  onPress={() => onBookPuja()}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15 }}>Book Suggested Puja / Pandit →</Text>
                </TouchableOpacity>
              )
            )}

            <View
              style={{
                marginTop: 12,
                backgroundColor: '#F5F3FF',
                borderWidth: 1,
                borderColor: '#DDD6FE',
                borderRadius: 12,
                padding: 12,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#5B21B6', marginBottom: 4 }}>
                💎 Kundali Gemstone Suggestion
              </Text>
              <Text style={{ fontSize: 12, color: '#334155', lineHeight: 18 }}>
                {result?.manglik?.boyManglik || result?.manglik?.girlManglik
                  ? 'Red Coral (Moonga) — Traditionally associated with Mars (Mangal) balance. Consult a verified Pandit before wearing.'
                  : 'Yellow Sapphire (Pukhraj) or Pearl (Moti) — Traditionally associated with harmony, wisdom, and peace. Consult a verified Pandit before wearing.'}
              </Text>
            </View>
          </View>
        )}

        {history.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Saved Matching Reports ({history.length})</Text>
            {history.slice(0, 10).map((h) => (
              <View key={h.id} style={[styles.histRow, { flexDirection: 'column', alignItems: 'stretch', gap: 6 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.histNames}>{h.person1Name} & {h.person2Name}</Text>
                  <Text style={styles.histScore}>{h.totalGuna}/{h.maxGuna} Gunas</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => setResult({ ...h, ashtakoot: h.ashtakootJson || h.ashtakoot })}
                    style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#1D4ED8' }}>View</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setP1Name(h.person1Name || '');
                      setP1Date(h.person1BirthDate ? String(h.person1BirthDate).slice(0, 10) : '');
                      setP1Time(h.person1BirthTime || '');
                      setP1Place(h.person1BirthPlace || '');
                      setP2Name(h.person2Name || '');
                      setP2Date(h.person2BirthDate ? String(h.person2BirthDate).slice(0, 10) : '');
                      setP2Time(h.person2BirthTime || '');
                      setP2Place(h.person2BirthPlace || '');
                      Alert.alert('Loaded for Edit', 'Details loaded into the form above. Update and tap Calculate.');
                    }}
                    style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#92400E' }}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={async () => {
                      try {
                        await api.deleteKundaliMatchingReport(h.id);
                        setHistory((prev) => prev.filter((item) => item.id !== h.id));
                        if (result?.id === h.id) setResult(null);
                      } catch (err: any) {
                        Alert.alert('Delete Failed', err?.message || 'Could not delete report.');
                      }
                    }}
                    style={{ backgroundColor: '#FEF2F2', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#DC2626' }}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <BirthDateCalendarModal
        visible={pickerTarget?.kind === 'date'}
        value={pickerTarget?.person === 1 ? p1Date : p2Date}
        onClose={() => setPickerTarget(null)}
        onSelect={(val) => {
          if (pickerTarget?.person === 1) setP1Date(val);
          else setP2Date(val);
          setPickerTarget(null);
        }}
      />
      <BirthTimePickerModal
        visible={pickerTarget?.kind === 'time'}
        value={pickerTarget?.person === 1 ? p1Time : p2Time}
        onClose={() => setPickerTarget(null)}
        onSelect={(val) => {
          if (pickerTarget?.person === 1) setP1Time(val);
          else setP2Time(val);
          setPickerTarget(null);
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
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.primary, marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: 4, marginTop: 6 },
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
  row: { flexDirection: 'row', marginTop: 4 },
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
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8D5B7',
  },
  scoreBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  scoreTitle: { fontSize: 22, fontWeight: '900', color: colors.primary },
  scoreBadge: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  summaryText: { fontSize: 13, color: colors.textPrimary, marginBottom: 10 },
  chartPair: { backgroundColor: '#FDF8EE', padding: 10, borderRadius: 10, marginBottom: 12 },
  chartMeta: { fontSize: 12, color: colors.textSecondary, fontWeight: '600', marginBottom: 2 },
  kootaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFE6',
  },
  kootaName: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  kootaExp: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  kootaPts: { fontSize: 14, fontWeight: '800', color: colors.primary },
  mangalBox: { marginTop: 12, backgroundColor: '#FFF7ED', padding: 12, borderRadius: 10 },
  mangalTitle: { fontSize: 13, fontWeight: '800', color: '#9A3412', marginBottom: 4 },
  mangalText: { fontSize: 12, color: '#7C2D12' },
  mangalSub: { fontSize: 11, color: '#9A3412', marginTop: 4, fontWeight: '600' },
  histRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F3EFE6' },
  histNames: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  histScore: { fontSize: 13, fontWeight: '800', color: colors.primary },
});
