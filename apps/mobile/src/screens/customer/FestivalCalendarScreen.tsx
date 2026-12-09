import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';

export const FestivalCalendarScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : Math.max(insets.top, 20) + 6;
  const [type, setType] = useState('All');
  const [festivals, setFestivals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFestivals = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.getFestivals(type);
      setFestivals(Array.isArray(res?.items) ? res.items : []);
    } catch {
      setFestivals([]);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    loadFestivals();
  }, [loadFestivals]);

  return (
    <View style={styles.safe}>
      <View style={[styles.header, { paddingTop: topPad }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#78350F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Festival & Vrat Calendar</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          {['All', 'Festival', 'Vrat'].map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setType(t)}
              style={[styles.chip, type === t && styles.chipActive]}
            >
              <Text style={[styles.chipText, type === t && styles.chipTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 28 }} />
        ) : (
          festivals.map((f) => (
            <View key={f.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.typeBadge}>{f.type}</Text>
                <Text style={styles.date}>{f.date}</Text>
              </View>
              <Text style={styles.name}>{f.name}</Text>
              <Text style={styles.desc}>{f.importance}</Text>
              <Text style={styles.subLabel}>Puja Vidhi: <Text style={styles.subVal}>{f.pujaProcedure}</Text></Text>
              <Text style={styles.subLabel}>Fasting: <Text style={styles.subVal}>{f.fastingInfo}</Text></Text>
              <Text style={styles.subLabel}>Mantra: <Text style={styles.subVal}>{f.relatedMantra}</Text></Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FDF8F2' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#FFFDF9',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8D6',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#78350F' },
  content: { padding: 16, paddingBottom: 40 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFF', fontWeight: '700' },
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#F3E8D6' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadge: { fontSize: 10, fontWeight: '800', color: '#92400E', backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  date: { fontSize: 12, fontWeight: '700', color: colors.primary },
  name: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginTop: 6 },
  desc: { fontSize: 12, color: '#475569', marginTop: 4, lineHeight: 18 },
  subLabel: { fontSize: 11, fontWeight: '700', color: '#78350F', marginTop: 6 },
  subVal: { fontWeight: '500', color: '#334155' },
});
