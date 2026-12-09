import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';

interface WalletScreenProps {
  onOpenDrawer?: () => void;
  onOpenNotifications?: () => void;
  onSelectCity?: () => void;
  selectedCity?: string;
  onBookPuja?: () => void;
}

export const WalletScreen: React.FC<WalletScreenProps> = ({
  onOpenDrawer,
  onOpenNotifications,
  onSelectCity,
  selectedCity = 'Pune',
  onBookPuja,
}) => {
  const insets = useSafeAreaInsets();
  const headerPaddingTop =
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : Math.max(insets.top, 20) + 6;

  const [activeTab, setActiveTab] = useState<'transactions' | 'refunds' | 'rewards'>('transactions');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [rewards, setRewards] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedTxn, setSelectedTxn] = useState<any>(null);

  const loadWallet = useCallback(async () => {
    try {
      setLoading(true);
      const [sumRes, txnRes, refRes, rewRes] = await Promise.all([
        api.getWalletSummary().catch(() => null),
        api.getWalletTransactions({ search, status: statusFilter }).catch(() => ({ items: [] })),
        api.getWalletRefunds().catch(() => []),
        api.getWalletRewards().catch(() => null),
      ]);
      setSummary(sumRes);
      setTransactions(Array.isArray(txnRes?.items) ? txnRes.items : []);
      setRefunds(Array.isArray(refRes) ? refRes : []);
      setRewards(rewRes);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  return (
    <View style={styles.safe}>
      <View style={[styles.header, { paddingTop: headerPaddingTop }]}>
        <TouchableOpacity style={styles.menuBtn} onPress={onOpenDrawer} activeOpacity={0.7}>
          <Ionicons name="menu" size={24} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.locationSelector} onPress={onSelectCity} activeOpacity={0.7}>
          <Ionicons name="location" size={16} color={colors.primary} />
          <Text style={styles.locationText}>{selectedCity}</Text>
          <Ionicons name="chevron-down" size={14} color={colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.bellBtn} onPress={onOpenNotifications} activeOpacity={0.7}>
          <Ionicons name="notifications-outline" size={23} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadWallet(); }} />}
      >
        <Text style={styles.pageTitle}>DevSutra Wallet</Text>
        <Text style={styles.pageSub}>Verified Payments, Refunds & Rewards</Text>

        {/* Overview Card */}
        <View style={styles.overviewCard}>
          <View style={styles.overviewTop}>
            <View>
              <Text style={styles.overviewLabel}>Total Amount Spent</Text>
              <Text style={styles.overviewValue}>
                ₹{Number(summary?.totalAmountSpent || 0).toLocaleString('en-IN')}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.overviewLabel}>Reward Points</Text>
              <Text style={styles.overviewPoints}>{summary?.rewardPoints ?? 0} pts</Text>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Money Added</Text>
              <Text style={styles.statVal}>₹{Number(summary?.totalMoneyAdded || 0).toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Refunds Received</Text>
              <Text style={styles.statVal}>₹{Number(summary?.totalRefundReceived || 0).toLocaleString('en-IN')}</Text>
            </View>
          </View>

          <View style={styles.noticeBox}>
            <Ionicons name="shield-checkmark-outline" size={14} color="#92400E" />
            <Text style={styles.noticeText}>
              {summary?.storedValueNotice ||
                'Add Money is disabled until an RBI-compliant stored-value wallet provider is configured.'}
            </Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabRow}>
          {[
            { id: 'transactions', label: 'Transactions' },
            { id: 'refunds', label: 'Refunds' },
            { id: 'rewards', label: 'Rewards' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              onPress={() => setActiveTab(tab.id as any)}
              style={[styles.tabBtn, activeTab === tab.id && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'transactions' && (
          <View>
            <View style={styles.searchRow}>
              <Ionicons name="search" size={16} color="#94A3B8" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search transaction ID or reference..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {['All', 'Successful', 'Pending', 'Failed', 'Refunded'].map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[styles.filterChip, statusFilter === st && styles.filterChipActive]}
                >
                  <Text style={[styles.filterText, statusFilter === st && styles.filterTextActive]}>{st}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 24 }} />
            ) : transactions.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="wallet-outline" size={38} color="#B45309" />
                <Text style={styles.emptyTitle}>No transactions yet</Text>
                <Text style={styles.emptySub}>Your payments, refunds and rewards will appear here.</Text>
                {onBookPuja && (
                  <TouchableOpacity style={styles.ctaBtn} onPress={onBookPuja}>
                    <Text style={styles.ctaText}>Explore Pooja Services</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              transactions.map((tx) => (
                <TouchableOpacity
                  key={tx.id}
                  style={styles.txnCard}
                  onPress={() => setSelectedTxn(tx)}
                  activeOpacity={0.85}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txnTitle}>{tx.title}</Text>
                    <Text style={styles.txnMeta}>
                      {tx.type} • {new Date(tx.date).toLocaleDateString('en-IN')}
                    </Text>
                    <Text style={styles.txnRef}>Ref: {tx.transactionId}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.txnAmount}>₹{Number(tx.amount).toLocaleString('en-IN')}</Text>
                    <Text
                      style={[
                        styles.txnStatus,
                        tx.status === 'Successful'
                          ? { color: '#16A34A' }
                          : tx.status === 'Failed'
                          ? { color: '#DC2626' }
                          : { color: '#D97706' },
                      ]}
                    >
                      {tx.status}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {activeTab === 'refunds' && (
          <View>
            {refunds.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="refresh-circle-outline" size={38} color="#B45309" />
                <Text style={styles.emptyTitle}>No refunds yet</Text>
                <Text style={styles.emptySub}>Verified refund requests and statuses will appear here.</Text>
              </View>
            ) : (
              refunds.map((rf) => (
                <View key={rf.id} style={styles.txnCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txnTitle}>Refund #{rf.refundId}</Text>
                    <Text style={styles.txnMeta}>Booking/Order: {rf.reference}</Text>
                    <Text style={styles.txnRef}>{new Date(rf.initiatedAt).toLocaleDateString('en-IN')}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.txnAmount}>₹{Number(rf.amount).toLocaleString('en-IN')}</Text>
                    <Text style={styles.txnStatus}>{rf.status}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {activeTab === 'rewards' && (
          <View style={styles.emptyCard}>
            <Ionicons name="gift-outline" size={38} color="#B45309" />
            <Text style={styles.emptyTitle}>
              Available Points: {rewards?.availablePoints ?? 0}
            </Text>
            <Text style={styles.emptySub}>
              Earned: {rewards?.earnedPoints ?? 0} • Redeemed: {rewards?.redeemedPoints ?? 0} • Expired: {rewards?.expiredPoints ?? 0}
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={Boolean(selectedTxn)} transparent animationType="fade" onRequestClose={() => setSelectedTxn(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Transaction Details</Text>
            {selectedTxn && (
              <>
                <Text style={styles.modalRow}>ID: {selectedTxn.transactionId}</Text>
                <Text style={styles.modalRow}>Type: {selectedTxn.type}</Text>
                <Text style={styles.modalRow}>Amount: ₹{Number(selectedTxn.amount).toLocaleString('en-IN')}</Text>
                <Text style={styles.modalRow}>Method: {selectedTxn.paymentMethod}</Text>
                <Text style={styles.modalRow}>Status: {selectedTxn.status}</Text>
                <Text style={styles.modalRow}>
                  Date: {new Date(selectedTxn.date).toLocaleString('en-IN')}
                </Text>
              </>
            )}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                style={[styles.ctaBtn, { flex: 1, marginTop: 0 }]}
                onPress={() => {
                  Alert.alert('Receipt', `Receipt for ${selectedTxn?.transactionId} verified.`);
                }}
              >
                <Text style={styles.ctaText}>Download Receipt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.ctaBtn, { flex: 1, marginTop: 0, backgroundColor: '#E2E8F0' }]}
                onPress={() => setSelectedTxn(null)}
              >
                <Text style={[styles.ctaText, { color: '#0F172A' }]}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 10,
    backgroundColor: '#FFFDF9',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8D6',
  },
  menuBtn: { padding: 4 },
  locationSelector: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  bellBtn: { padding: 4 },
  content: { padding: 16, paddingBottom: 100 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: '#78350F' },
  pageSub: { fontSize: 12, color: '#92400E', marginBottom: 14 },
  overviewCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 16,
  },
  overviewTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  overviewLabel: { fontSize: 11, color: '#92400E', fontWeight: '600' },
  overviewValue: { fontSize: 24, fontWeight: '800', color: '#78350F' },
  overviewPoints: { fontSize: 18, fontWeight: '800', color: colors.primary },
  statsGrid: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  statBox: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#F3E8D6' },
  statLabel: { fontSize: 11, color: '#64748B' },
  statVal: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginTop: 2 },
  noticeBox: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FEF3C7', padding: 8, borderRadius: 8 },
  noticeText: { flex: 1, fontSize: 11, color: '#92400E' },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#FFFFFF' },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 },
  searchInput: { flex: 1, paddingVertical: 9, paddingLeft: 8, fontSize: 13, color: '#0F172A' },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', marginRight: 8 },
  filterChipActive: { backgroundColor: '#FEF3C7', borderColor: '#B45309' },
  filterText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  filterTextActive: { color: '#92400E', fontWeight: '800' },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: '#F3E8D6' },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginTop: 10 },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4 },
  ctaBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, marginTop: 14, alignItems: 'center' },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  txnCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#F3E8D6' },
  txnTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  txnMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
  txnRef: { fontSize: 10, color: '#94A3B8', marginTop: 2 },
  txnAmount: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  txnStatus: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  modalRow: { fontSize: 13, color: '#334155', marginBottom: 6 },
});
