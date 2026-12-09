import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';

const FILTERS = ['All', 'Upcoming', 'Completed', 'Cancelled'];

export const SpiritualJourneyScreen: React.FC<{
  onBack: () => void;
  onNavigate?: (screen: string, params?: any) => void;
}> = ({ onBack, onNavigate }) => {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : Math.max(insets.top, 20) + 6;
  const [filter, setFilter] = useState('All');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadJourney = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.getMySpiritualJourney(filter);
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    loadJourney();
  }, [loadJourney]);

  return (
    <View style={styles.safe}>
      <View style={[styles.header, { paddingTop: topPad }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#78350F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Spiritual Journey</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadJourney();
            }}
            colors={[colors.primary]}
          />
        }
      >
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.chip, filter === f && styles.chipActive]}
            >
              <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 32 }} />
        ) : items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="sparkles-outline" size={40} color="#B45309" />
            <Text style={styles.emptyTitle}>No spiritual activity yet</Text>
            <Text style={styles.emptySub}>
              Your Puja bookings, Pandit consultations, Store orders, and Horoscope reports will appear here.
            </Text>
          </View>
        ) : (
          items.map((item) => (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.85}
              onPress={() => item.route && onNavigate?.(item.route)}
              style={styles.card}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.typeBadge}>{item.type}</Text>
                <Text style={styles.statusText}>{item.status}</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.desc}>{item.description}</Text>
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Text style={styles.meta}>Ref: {String(item.referenceId).slice(0, 14)}</Text>
                <Text style={styles.meta}>{String(item.date).slice(0, 10)}</Text>
              </View>
            </TouchableOpacity>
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
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', marginRight: 8 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFF', fontWeight: '700' },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: '#F3E8D6' },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginTop: 10 },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4, lineHeight: 18 },
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#F3E8D6' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  typeBadge: { fontSize: 10, fontWeight: '800', color: '#92400E', backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  title: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginTop: 6 },
  desc: { fontSize: 12, color: '#475569', marginTop: 3 },
  meta: { fontSize: 11, color: '#94A3B8' },
});
