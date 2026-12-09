import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Linking,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';

export const TempleDirectoryScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : Math.max(insets.top, 20) + 6;
  const [search, setSearch] = useState('');
  const [temples, setTemples] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTemples = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.getTemples(undefined, search);
      setTemples(Array.isArray(res?.items) ? res.items : []);
    } catch {
      setTemples([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadTemples();
  }, [loadTemples]);

  const openDirections = (t: any) => {
    const query = t.latitude && t.longitude ? `${t.latitude},${t.longitude}` : encodeURIComponent(`${t.name} ${t.city}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
  };

  return (
    <View style={styles.safe}>
      <View style={[styles.header, { paddingTop: topPad }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#78350F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Temple Directory</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search temple, deity, or city..."
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 28 }} />
        ) : (
          temples.map((t) => (
            <View key={t.id} style={styles.card}>
              <Text style={styles.name}>{t.name}</Text>
              <Text style={styles.deity}>{t.deity} • {t.city}, {t.state}</Text>
              <Text style={styles.desc}>{t.description}</Text>
              <Text style={styles.timings}>Darshan: {t.darshanTimings}</Text>
              <TouchableOpacity style={styles.dirBtn} onPress={() => openDirections(t)}>
                <Ionicons name="navigate-outline" size={16} color="#FFF" />
                <Text style={styles.dirBtnText}>Get Directions</Text>
              </TouchableOpacity>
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
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 },
  searchInput: { flex: 1, paddingVertical: 9, paddingLeft: 8, fontSize: 13 },
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#F3E8D6' },
  name: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  deity: { fontSize: 12, fontWeight: '700', color: '#92400E', marginTop: 2 },
  desc: { fontSize: 12, color: '#475569', marginTop: 6, lineHeight: 18 },
  timings: { fontSize: 12, fontWeight: '600', color: '#15803D', marginTop: 6 },
  dirBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primary, paddingVertical: 9, borderRadius: 10, marginTop: 10 },
  dirBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
});
