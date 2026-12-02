import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  StatusBar,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { api } from '../../api/client';

interface CustomerProfileScreenProps {
  onBack?: () => void;
  onNavigateAddresses: () => void;
  onNavigateOrders: () => void;
  onSelectLanguage: () => void;
  onSwitchToPandit: () => void;
}

export const CustomerProfileScreen: React.FC<CustomerProfileScreenProps> = ({
  onBack,
  onNavigateAddresses,
  onNavigateOrders,
  onSelectLanguage,
  onSwitchToPandit,
}) => {
  const { user, logout, refreshProfile } = useAuth();
  const { t, nativeLanguageName } = useLanguage();
  const insets = useSafeAreaInsets();
  const headerPaddingTop = Platform.OS === 'android'
    ? (StatusBar.currentHeight || 28) + 8
    : Math.max(insets.top, 20) + 6;

  const [loggingOut, setLoggingOut] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [city, setCity] = useState((user as any)?.city || (user as any)?.customerProfile?.city || 'Pune');
  const [stateName, setStateName] = useState((user as any)?.state || (user as any)?.customerProfile?.state || 'Maharashtra');

  useEffect(() => {
    refreshProfile().catch(() => {});
  }, []);

  useEffect(() => {
    const f = user?.firstName || (user as any)?.customerProfile?.firstName || '';
    const l = user?.lastName || (user as any)?.customerProfile?.lastName || '';
    const c = (user as any)?.city || (user as any)?.customerProfile?.city || 'Pune';
    const s = (user as any)?.state || (user as any)?.customerProfile?.state || 'Maharashtra';
    setFirstName(f.toLowerCase() === 'devotee' ? '' : f);
    setLastName(l);
    setCity(c);
    setStateName(s);
  }, [user]);

  const handleSaveProfile = async () => {
    if (!firstName.trim()) {
      Alert.alert('Name Required', 'Please enter your first name.');
      return;
    }
    try {
      setSavingProfile(true);
      await api.updateCustomerProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        city: city.trim() || 'Pune',
        state: stateName.trim() || 'Maharashtra',
      });
      await refreshProfile();
      setEditModalVisible(false);
    } catch (e: any) {
      Alert.alert('Update Failed', e?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(t('drawer_logout'), 'Are you sure you want to sign out of your DevSutra account?', [
      { text: t('common_cancel'), style: 'cancel' },
      {
        text: t('drawer_logout'),
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await logout();
          } catch (e) {
            console.warn('Logout error:', e);
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  const resolvedFullName = (() => {
    const fn = (user?.firstName || (user as any)?.customerProfile?.firstName || '').trim();
    const ln = (user?.lastName || (user as any)?.customerProfile?.lastName || '').trim();
    const joined = `${fn} ${ln}`.trim();
    return joined || 'Sacred Devotee';
  })();

  return (
    <View style={styles.safe}>
      {/* Top Header */}
      <View style={[styles.topBar, { paddingTop: headerPaddingTop }]}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 36 }} />
        )}
        <Text style={styles.topBarTitle}>{t('profile_title')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Card Header */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={36} color={colors.primary} />
          </View>
          <View style={styles.profileDetails}>
            <Text style={styles.userName}>{resolvedFullName}</Text>
            {user?.email && !user.email.endsWith('@devsutra.in') && !user.email.endsWith('@devsutra.com') && (
              <Text style={styles.userEmail}>{user.email}</Text>
            )}
            {user?.phoneNumber && (
              <Text style={styles.userPhone}>
                <Ionicons name="call-outline" size={12} color={colors.textSecondary} />{' '}
                {user.phoneNumber}
              </Text>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <View style={[styles.devoteeBadge, { marginTop: 0 }]}>
                <Ionicons name="sparkles" size={12} color={colors.secondary} />
                <Text style={styles.devoteeBadgeText}>{t('profile_verified_member')}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setEditModalVisible(true)}
                style={styles.editProfileChip}
              >
                <Ionicons name="create-outline" size={12} color={colors.primary} />
                <Text style={styles.editProfileChipText}>{t('profile_edit_btn')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Quick Menu Options */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>{t('profile_account_section')}</Text>

          <TouchableOpacity style={styles.menuItem} onPress={onNavigateAddresses}>
            <View style={[styles.menuIconBg, { backgroundColor: colors.backgroundLight }]}>
              <Ionicons name="location-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuItemTitle}>{t('profile_saved_venues')}</Text>
              <Text style={styles.menuItemSubtitle}>{t('profile_saved_venues_sub')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.borderDark} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={onNavigateOrders}>
            <View style={[styles.menuIconBg, { backgroundColor: colors.secondaryLight }]}>
              <Ionicons name="bag-check-outline" size={20} color={colors.secondary} />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuItemTitle}>{t('profile_orders')}</Text>
              <Text style={styles.menuItemSubtitle}>{t('profile_orders_sub')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.borderDark} />
          </TouchableOpacity>
        </View>

        {/* Preferences Section */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>{t('profile_preferences_section')}</Text>

          <TouchableOpacity style={styles.menuItem} onPress={onSelectLanguage}>
            <View style={[styles.menuIconBg, { backgroundColor: colors.goldLight }]}>
              <Ionicons name="globe-outline" size={20} color={colors.goldDark} />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuItemTitle}>{t('profile_language_title')}</Text>
              <Text style={styles.menuItemSubtitle}>
                {t('profile_language_sub', { lang: nativeLanguageName })}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.borderDark} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.menuItem} onPress={onSwitchToPandit}>
            <View style={[styles.menuIconBg, { backgroundColor: colors.secondaryLight }]}>
              <Ionicons name="school-outline" size={20} color={colors.secondary} />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuItemTitle}>{t('profile_pandit_title')}</Text>
              <Text style={styles.menuItemSubtitle}>{t('profile_pandit_sub')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.borderDark} />
          </TouchableOpacity>
        </View>

        {/* Support & Legal */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>{t('profile_support_section')}</Text>

          <View style={styles.menuItem}>
            <View style={[styles.menuIconBg, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#166534" />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuItemTitle}>{t('profile_guarantee_title')}</Text>
              <Text style={styles.menuItemSubtitle}>{t('profile_guarantee_sub')}</Text>
            </View>
          </View>

          <View style={styles.menuItem}>
            <View style={[styles.menuIconBg, { backgroundColor: colors.backgroundLight }]}>
              <Ionicons name="headset-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuItemTitle}>{t('profile_care_title')}</Text>
              <Text style={styles.menuItemSubtitle}>support@devsutra.com • 9 AM - 9 PM</Text>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} disabled={loggingOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutBtnText}>
            {loggingOut ? t('profile_signing_out') : t('profile_sign_out')}
          </Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>DevSutra App v1.0.0 (Vedic Edition)</Text>
      </ScrollView>

      {/* Edit Name & City Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('profile_edit_modal_title')}</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>{t('profile_first_name')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Jay"
              value={firstName}
              onChangeText={setFirstName}
            />

            <Text style={styles.modalLabel}>{t('profile_last_name')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Kulkarni"
              value={lastName}
              onChangeText={setLastName}
            />

            <Text style={styles.modalLabel}>{t('profile_city')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Pune"
              value={city}
              onChangeText={setCity}
            />

            <Text style={styles.modalLabel}>{t('profile_state')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Maharashtra"
              value={stateName}
              onChangeText={setStateName}
            />

            <TouchableOpacity
              style={styles.modalSaveBtn}
              onPress={handleSaveProfile}
              disabled={savingProfile}
            >
              {savingProfile ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.modalSaveText}>{t('profile_save_btn')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.backgroundDark,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  profileDetails: {
    flex: 1,
    marginLeft: 14,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  userEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  userPhone: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  devoteeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  devoteeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.secondary,
  },
  menuSection: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 6,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuIconBg: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextCol: {
    flex: 1,
    marginLeft: 12,
  },
  menuItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  menuItemSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.error,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.error,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 20,
  },
  editProfileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF4E0',
    borderWidth: 1,
    borderColor: '#E8CFA2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  editProfileChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 12, 6, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: '#FFFDF8',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E8CFA2',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E2D4BC',
    borderRadius: 10,
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: colors.textPrimary,
    marginBottom: 10,
  },
  modalSaveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  modalSaveText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
