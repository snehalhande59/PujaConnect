import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Linking,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';

export const AskPanditScreen: React.FC<{
  onBack: () => void;
  onNavigate?: (screen: string, params?: any) => void;
}> = ({ onBack, onNavigate }) => {
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : Math.max(insets.top, 20) + 6;
  const [pandits, setPandits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);

  const loadPandits = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.getPandits();
      const list = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
      setPandits(list.filter((p: any) => p.isVerified !== false));
    } catch {
      setPandits([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPandits();
  }, [loadPandits]);

  const startLiveChat = async (pandit: any) => {
    try {
      const ticket: any = await api.startPanditChat(
        pandit.id,
        `Namaste ${pandit.user?.name || 'Panditji'}, I would like to consult you.`,
      );
      setActiveChat(ticket);
      setMessages(Array.isArray(ticket?.messages) ? ticket.messages : []);
    } catch (err: any) {
      Alert.alert('Chat Unavailable', err?.message || 'Please login to start a consultation.');
    }
  };

  const refreshMessages = async () => {
    if (!activeChat?.id) return;
    try {
      const ticket: any = await api.getPanditChatMessages(activeChat.id);
      setMessages(Array.isArray(ticket?.messages) ? ticket.messages : []);
    } catch {}
  };

  const sendMessage = async () => {
    if (!msgText.trim() || !activeChat?.id) return;
    try {
      setSending(true);
      await api.sendPanditChatMessage(activeChat.id, msgText.trim());
      setMsgText('');
      await refreshMessages();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not send message');
    } finally {
      setSending(false);
    }
  };

  const openWhatsApp = (pandit: any) => {
    const phone = String(pandit?.whatsappNumber || pandit?.user?.phone || '').replace(/\D/g, '');
    if (!phone) {
      Alert.alert('WhatsApp Unavailable', 'This Pandit has not enabled WhatsApp consultation.');
      return;
    }
    const text = encodeURIComponent('Namaste, I want to consult you through DevSutra.');
    Linking.openURL(`https://wa.me/${phone}?text=${text}`);
  };

  return (
    <View style={styles.safe}>
      <View style={[styles.header, { paddingTop: topPad }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#78350F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ask a Pandit</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 32 }} />
        ) : pandits.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="person-outline" size={38} color="#B45309" />
            <Text style={styles.emptyTitle}>No verified Pandits available</Text>
          </View>
        ) : (
          pandits.map((p) => (
            <View key={p.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{p.user?.name || 'Verified Pandit'}</Text>
                <Text style={styles.verifiedBadge}>✓ Verified</Text>
              </View>
              <Text style={styles.meta}>
                {p.experienceYears || 5}+ yrs exp • {p.city || 'India'}
              </Text>
              <Text style={styles.meta}>
                Languages: {Array.isArray(p.languages) ? p.languages.join(', ') : p.languages || 'Hindi, Marathi, Sanskrit'}
              </Text>
              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.chatBtn} onPress={() => startLiveChat(p)}>
                  <Ionicons name="chatbubble-ellipses-outline" size={16} color="#FFF" />
                  <Text style={styles.chatBtnText}>Live Chat</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.waBtn} onPress={() => openWhatsApp(p)}>
                  <Ionicons name="logo-whatsapp" size={16} color="#15803D" />
                  <Text style={styles.waBtnText}>WhatsApp</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.bookBtn}
                  onPress={() => onNavigate?.('PanditDetail', { panditId: p.id })}
                >
                  <Text style={styles.bookBtnText}>Profile</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={Boolean(activeChat)} animationType="slide" onRequestClose={() => setActiveChat(null)}>
        <View style={[styles.safe, { paddingTop: topPad }]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => setActiveChat(null)}>
              <Ionicons name="close" size={24} color="#78350F" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Pandit Consultation</Text>
            <TouchableOpacity onPress={refreshMessages}>
              <Ionicons name="refresh" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ flex: 1, padding: 16 }}>
            {messages.map((m) => (
              <View
                key={m.id}
                style={[styles.msgBubble, m.isAdmin ? styles.msgAdmin : styles.msgUser]}
              >
                <Text style={styles.msgText}>{m.message}</Text>
                <Text style={styles.msgTime}>{String(m.createdAt).slice(11, 16)}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Type your question..."
              value={msgText}
              onChangeText={setMsgText}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={sendMessage} disabled={sending}>
              <Ionicons name="send" size={18} color="#FFF" />
            </TouchableOpacity>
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
    paddingBottom: 12,
    backgroundColor: '#FFFDF9',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8D6',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#78350F' },
  content: { padding: 16, paddingBottom: 40 },
  emptyCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 28, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 8 },
  card: { backgroundColor: '#FFF', borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#F3E8D6' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  verifiedBadge: { fontSize: 11, fontWeight: '700', color: '#15803D', backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  meta: { fontSize: 12, color: '#475569', marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chatBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primary, paddingVertical: 9, borderRadius: 10 },
  chatBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  waBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#DCFCE7', paddingVertical: 9, borderRadius: 10 },
  waBtnText: { color: '#15803D', fontWeight: '700', fontSize: 12 },
  bookBtn: { paddingHorizontal: 14, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  bookBtnText: { color: '#475569', fontWeight: '700', fontSize: 12 },
  msgBubble: { padding: 10, borderRadius: 12, marginBottom: 8, maxWidth: '82%' },
  msgUser: { alignSelf: 'flex-end', backgroundColor: '#FEF3C7' },
  msgAdmin: { alignSelf: 'flex-start', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0' },
  msgText: { fontSize: 13, color: '#0F172A' },
  msgTime: { fontSize: 10, color: '#94A3B8', marginTop: 4, alignSelf: 'flex-end' },
  inputRow: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  input: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  sendBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 10 },
});
