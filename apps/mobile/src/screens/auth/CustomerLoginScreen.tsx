import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { DevSutraLogo } from '../../components/common/DevSutraLogo';
import { OTPWidget, DefaultWidget } from '@msg91comm/sendotp-react-native';

declare const process: any;

const MSG91_WIDGET_ID =
  process.env.EXPO_PUBLIC_MSG91_WIDGET_ID || '366b7a694f47303732323236';
const MSG91_TOKEN_AUTH =
  process.env.EXPO_PUBLIC_MSG91_WIDGET_TOKEN_AUTH ||
  process.env.EXPO_PUBLIC_MSG91_TOKEN_AUTH ||
  '295404TnCaCSX6Dohd6b07ff1bP1';

interface CustomerLoginScreenProps {
  onBack: () => void;
  onLoginSuccess: (user: any, isNewCustomer: boolean) => void;
  onNavigateForgotPassword?: () => void;
}

export const CustomerLoginScreen: React.FC<CustomerLoginScreenProps> = ({
  onBack,
  onLoginSuccess,
}) => {
  const {
    loginCustomer,
    loginCustomerWithWidgetToken,
    sendCustomerOtp,
    loginCustomerWithOtp,
  } = useAuth();
  const { t } = useLanguage();

  // Auth mode & inputs
  const [authMode, setAuthMode] = useState<'otp' | 'password'>('otp');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [reqId, setReqId] = useState<string | undefined>(undefined);
  const [showWidget, setShowWidget] = useState(false);

  // Status & loading
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Handle completion from official MSG91 DefaultWidget modal
  const handleVerificationComplete = async (result: any) => {
    setShowWidget(false);
    if (!result) return;
    if (result.success) {
      const accessToken = result.message;
      const rawId = result.identifier || phone;
      const cleanDigits = (rawId || '').replace(/[^0-9]/g, '');
      const last10 = cleanDigits.slice(-10);
      const formattedPhone = `+91${last10}`;

      try {
        setLoading(true);
        setError(null);
        setSuccess('Mobile verified! Signing in to DevSutra...');
        const res = await loginCustomerWithWidgetToken(
          formattedPhone,
          accessToken,
          fullName.trim() || undefined,
        );
        if (res.user?.role === 'PANDIT') {
          setSuccess(`Namaste Pt. ${res.user.firstName || ''}! Redirecting to Pandit Portal...`);
        } else {
          setSuccess('Verification successful! Welcome to DevSutra.');
        }
        onLoginSuccess(res.user, Boolean(res.isNewCustomer));
      } catch (err: any) {
        setError(err?.message || 'Server verification failed. Please try again.');
      } finally {
        setLoading(false);
      }
    } else {
      if (
        result.message &&
        result.message !== 'Widget closed' &&
        result.message !== 'cancelled'
      ) {
        let msg = typeof result.message === 'string' ? result.message : '';
        if (
          !msg ||
          msg.toLowerCase().includes('verification failed') ||
          msg.toLowerCase().includes('failed')
        ) {
          msg = 'चुकीचा किंवा कालबाह्य OTP (Incorrect or expired verification code). कृपया SMS मधील नवीन OTP टाका किंवा Resend SMS वर क्लिक करा.';
        }
        setError(msg);
      }
    }
  };

  // Initialize official MSG91 React Native SDK on mount
  useEffect(() => {
    try {
      if (MSG91_WIDGET_ID && MSG91_TOKEN_AUTH) {
        OTPWidget.initializeWidget(MSG91_WIDGET_ID, MSG91_TOKEN_AUTH);
      }
    } catch (e) {
      console.warn('[MSG91 SDK] initializeWidget error:', e);
    }
  }, []);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  // Mask phone for display (e.g. +91 98******45)
  const maskPhone = (val: string) => {
    const digits = val.replace(/[^0-9]/g, '');
    if (digits.length >= 10) {
      const last10 = digits.slice(-10);
      return `+91 ${last10.slice(0, 2)}******${last10.slice(-2)}`;
    }
    return val;
  };

  const handlePasswordLogin = async () => {
    if (loading) return;
    setError(null);
    setSuccess(null);
    if (!emailInput.trim() || !passwordInput) {
      setError('Please enter your email/mobile and password.');
      return;
    }
    try {
      setLoading(true);
      const res = await loginCustomer(emailInput.trim(), passwordInput);
      setSuccess('Welcome back to DevSutra!');
      onLoginSuccess(res.user, false);
    } catch (err: any) {
      setError(err?.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // 1. Send OTP Request (Mobile OTP with explicit 4-digit parameter)
  const handleSendOtp = async () => {
    if (loading) return;
    setError(null);
    setSuccess(null);

    const cleaned = phone.trim().replace(/[^0-9]/g, '');
    if (!cleaned) {
      setError('Please enter your 10-digit mobile number.');
      return;
    }

    if (cleaned.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setError('Please enter a valid mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    const sdkIdentifier = `91${cleaned}`;
    const formattedPhone = `+91${cleaned}`;

    if (!MSG91_TOKEN_AUTH) {
      setError('SMS authentication is not configured. Please restart the app.');
      return;
    }

    try {
      setLoading(true);

      let extractedReqId: string | undefined = undefined;
      let directToken: string | undefined = undefined;
      let sdkFailed = false;

      // 1. Try Official MSG91 React Native SDK first
      try {
        if (MSG91_WIDGET_ID && MSG91_TOKEN_AUTH) {
          await OTPWidget.initializeWidget(MSG91_WIDGET_ID, MSG91_TOKEN_AUTH);
        }

        const sdkRes = await OTPWidget.sendOTP({
          identifier: sdkIdentifier,
          otp_length: 4,
          otpLength: 4,
        });

        if (
          sdkRes?.type === 'success' ||
          sdkRes?.status === 'success' ||
          sdkRes?.message === 'OTP sent successfully'
        ) {
          directToken =
            sdkRes?.invisibleVerified === true
              ? sdkRes?.['access-token'] ||
                sdkRes?.accessToken ||
                (typeof sdkRes?.message === 'string' ? sdkRes.message : undefined)
              : sdkRes?.['access-token'] || sdkRes?.accessToken;

          extractedReqId =
            sdkRes?.reqId ||
            sdkRes?.data?.reqId ||
            (typeof sdkRes?.message === 'string' && sdkRes.message.trim().length > 0
              ? sdkRes.message.trim()
              : undefined);
        } else {
          sdkFailed = true;
          console.warn('[MSG91 SDK] Client sendOTP returned non-success:', sdkRes);
        }
      } catch (sdkErr: any) {
        sdkFailed = true;
        console.warn('[MSG91 SDK] Client sendOTP error:', sdkErr);
      }

      // 2. Seamless Fallback to Backend Cloud SMS Dispatcher if client SDK fails or IP is blocked
      if ((sdkFailed || !extractedReqId) && !directToken) {
        console.log('[DevSutra Auth] Seamlessly falling back to server-side SMS dispatch...');
        try {
          const backendRes = await sendCustomerOtp(formattedPhone, 'sms');
          if (backendRes && (backendRes.success || backendRes.reqId)) {
            extractedReqId = backendRes.reqId || 'BACKEND_SENT';
          } else {
            throw new Error(backendRes?.message || 'Failed to dispatch SMS verification code.');
          }
        } catch (backendErr: any) {
          let msg = backendErr?.message || 'Failed to dispatch SMS verification code.';
          if (msg.includes('IPBlocked') || msg.toLowerCase().includes('ip blocked')) {
            msg =
              'नेटवर्क सुरक्षा ब्लॉक (IP Temporarily Blocked). कृपया ३० सेकंद थांबा, किंवा मोबाईल डेटा / वाय-फाय स्विच करून पुन्हा प्रयत्न करा.';
          }
          throw new Error(msg);
        }
      }

      // Handle Invisible OTP / Direct Verification
      if (directToken) {
        const res = await loginCustomerWithWidgetToken(
          formattedPhone,
          directToken,
          fullName.trim() || undefined,
        );
        if (res.user?.role === 'PANDIT') {
          setSuccess(`Namaste Pt. ${res.user.firstName || ''}! Redirecting to Pandit Portal...`);
        } else {
          setSuccess('Verification successful! Welcome to DevSutra.');
        }
        onLoginSuccess(res.user, Boolean(res.isNewCustomer));
        return;
      }

      if (!extractedReqId) {
        throw new Error('Verification session could not be established. Please try again.');
      }

      setReqId(extractedReqId);
      setOtpSent(true);
      setCooldown(60);
      setSuccess(
        `४-अंकी पडताळणी कोड SMS द्वारे पाठवला आहे (${maskPhone(formattedPhone)}).`,
      );
    } catch (sdkError: any) {
      let errMsg =
        sdkError?.message ||
        'Failed to dispatch SMS verification code. Please check your mobile number and try again.';
      if (errMsg === 'IPBlocked' || errMsg.includes('IPBlocked')) {
        errMsg =
          'नेटवर्क सुरक्षा ब्लॉक (IP Temporarily Blocked). कृपया ३० सेकंद थांबा किंवा मोबाईल डेटा / वाय-फाय स्विच करून पुन्हा प्रयत्न करा.';
      } else if (errMsg === 'AuthenticationFailure' || errMsg.includes('AuthenticationFailure')) {
        errMsg = 'SMS gateway authentication error. Please retry in a moment.';
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  // 2. Verify OTP Request (Dual-path: Client SDK with Server Fallback)
  const handleVerifyOtp = async () => {
    if (loading) return;
    setError(null);
    setSuccess(null);

    const cleanOtp = otp.trim().replace(/[^0-9]/g, '');
    if (!cleanOtp || cleanOtp.length < 4 || cleanOtp.length > 6) {
      setError('कृपया ४-अंकी पडताळणी कोड टाका (Please enter 4-digit verification code).');
      return;
    }

    const cleanPhone = `+91${phone.trim().replace(/[^0-9]/g, '')}`;

    if (!reqId) {
      setError('Verification session expired or missing. Please request a new verification code.');
      setOtpSent(false);
      return;
    }

    try {
      setLoading(true);

      let verifiedUser: any = null;
      let isNew: boolean = false;

      // Path A: If dispatched via Backend, verify directly through NestJS Backend
      if (reqId === 'BACKEND_SENT' || reqId.startsWith('backend')) {
        const res = await loginCustomerWithOtp(
          cleanPhone,
          cleanOtp,
          fullName.trim() || undefined,
          reqId,
        );
        verifiedUser = res.user;
        isNew = Boolean(res.isNewCustomer);
      } else {
        // Path B: Dispatched via Client SDK -> Attempt MSG91 SDK verifyOTP
        let accessToken: string | undefined = undefined;
        let clientVerifyFailed = false;

        try {
          if (MSG91_WIDGET_ID && MSG91_TOKEN_AUTH) {
            await OTPWidget.initializeWidget(MSG91_WIDGET_ID, MSG91_TOKEN_AUTH);
          }

          const verifyRes = await OTPWidget.verifyOTP({
            reqId,
            otp: cleanOtp,
          });

          if (
            verifyRes?.type === 'error' ||
            verifyRes?.type === 'failed' ||
            verifyRes?.status === 'fail' ||
            (verifyRes as any)?.success === false ||
            (typeof verifyRes?.message === 'string' &&
              verifyRes.message.toLowerCase().includes('failed'))
          ) {
            clientVerifyFailed = true;
          } else {
            accessToken =
              verifyRes?.['access-token'] ||
              verifyRes?.accessToken ||
              verifyRes?.data?.['access-token'] ||
              verifyRes?.data?.accessToken ||
              (verifyRes?.type === 'success' &&
              typeof verifyRes?.message === 'string' &&
              verifyRes.message.trim().length > 0
                ? verifyRes.message.trim()
                : undefined);
          }
        } catch (e) {
          clientVerifyFailed = true;
        }

        // Validate access token with backend if SDK returned it
        if (accessToken) {
          try {
            const res = await loginCustomerWithWidgetToken(
              cleanPhone,
              accessToken,
              fullName.trim() || undefined,
            );
            verifiedUser = res.user;
            isNew = Boolean(res.isNewCustomer);
          } catch (widgetErr) {
            clientVerifyFailed = true;
          }
        }

        // If client SDK verify failed or token verification failed, verify via backend server API
        if (clientVerifyFailed || !verifiedUser) {
          const res = await loginCustomerWithOtp(
            cleanPhone,
            cleanOtp,
            fullName.trim() || undefined,
            reqId,
          );
          verifiedUser = res.user;
          isNew = Boolean(res.isNewCustomer);
        }
      }

      if (verifiedUser?.role === 'PANDIT') {
        setSuccess(`Namaste Pt. ${verifiedUser.firstName || ''}! Redirecting to Pandit Portal...`);
      } else {
        setSuccess('Verification successful! Welcome to DevSutra.');
      }
      onLoginSuccess(verifiedUser, isNew);
    } catch (e: any) {
      let msg = e.message || 'पडताळणी अयशस्वी झाली. कृपया पुन्हा प्रयत्न करा.';
      const lower = msg.toLowerCase();
      if (
        lower.includes('verification failed') ||
        lower.includes('authentication') ||
        lower.includes('unauthorized') ||
        lower.includes('invalid')
      ) {
        msg =
          'पडताळणी अयशस्वी झाली किंवा कोड कालबाह्य झाला आहे. कृपया Resend SMS वर क्लिक करून नवीन कोडने प्रयत्न करा.';
      } else if (lower.includes('ipblocked') || lower.includes('ip blocked')) {
        msg =
          'नेटवर्क सुरक्षा ब्लॉक (IP Temporarily Blocked). कृपया ३० सेकंद थांबा, किंवा मोबाईल डेटा स्विच करा.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // 3. Resend OTP Request (Dual-path: Client SDK with Server Fallback)
  const handleResendOtp = async () => {
    if (loading || cooldown > 0) return;
    setError(null);
    setSuccess(null);

    const formattedPhone = `+91${phone.trim().replace(/[^0-9]/g, '')}`;

    try {
      setLoading(true);

      let resent = false;

      // If session was from client SDK, try retryOTP
      if (reqId && reqId !== 'BACKEND_SENT' && !reqId.startsWith('backend')) {
        try {
          if (MSG91_WIDGET_ID && MSG91_TOKEN_AUTH) {
            await OTPWidget.initializeWidget(MSG91_WIDGET_ID, MSG91_TOKEN_AUTH);
          }

          const retryRes = await OTPWidget.retryOTP({
            reqId,
            retryChannel: 11,
            otp_length: 4,
            otpLength: 4,
          });

          if (
            retryRes?.type === 'success' ||
            retryRes?.status === 'success' ||
            retryRes?.message === 'OTP resent successfully'
          ) {
            const newReqId =
              retryRes?.reqId ||
              retryRes?.data?.reqId ||
              (typeof retryRes?.message === 'string' && retryRes.message.trim().length > 0
                ? retryRes.message.trim()
                : undefined);

            if (newReqId) {
              setReqId(newReqId);
            }
            resent = true;
          }
        } catch (sdkRetryErr) {
          console.warn('[MSG91 SDK] retryOTP failed, falling back to server dispatch');
        }
      }

      // If client retry failed or session was via backend, use backend dispatch
      if (!resent) {
        const backendRes = await sendCustomerOtp(formattedPhone, 'sms');
        if (backendRes && (backendRes.success || backendRes.reqId)) {
          setReqId(backendRes.reqId || 'BACKEND_SENT');
          resent = true;
        } else {
          throw new Error(backendRes?.message || 'Failed to resend SMS verification code.');
        }
      }

      setCooldown(60);
      setSuccess('४-अंकी पडताळणी कोड पुन्हा SMS द्वारे पाठवला आहे.');
    } catch (retryErr: any) {
      let errorMsg =
        retryErr?.message ||
        'Failed to resend SMS code. Please wait and try again.';
      if (errorMsg.includes('IPBlocked') || errorMsg.toLowerCase().includes('ip blocked')) {
        errorMsg =
          'नेटवर्क सुरक्षा ब्लॉक (IP Temporarily Blocked). कृपया ३० सेकंद थांबा, किंवा मोबाईल डेटा / वाय-फाय स्विच करा.';
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {/* Top Header Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn} accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={20} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>{t('login_topbar')}</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand & Welcome Hero */}
          <View style={styles.header}>
            <DevSutraLogo variant="vertical" size="md" />
            <Text style={styles.mantraText}>॥ ॐ श्री गणेशाय नमः ॥</Text>
            <Text style={styles.title}>{t('welcome_title')}</Text>
            <Text style={styles.subtitle}>{t('login_subtitle')}</Text>
          </View>

          {/* Error Message Box */}
          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={colors.error} />
              <Text style={styles.errorBoxText}>{error}</Text>
            </View>
          )}

          {/* Success Message Box */}
          {success && (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.successBoxText}>{success}</Text>
            </View>
          )}

          {/* Main Auth Card */}
          <View style={styles.formCard}>
            <View style={styles.modeTabsRow}>
              <TouchableOpacity
                style={[styles.modeTabBtn, authMode === 'otp' && styles.modeTabBtnActive]}
                onPress={() => {
                  setAuthMode('otp');
                  setError(null);
                }}
              >
                <Text style={[styles.modeTabText, authMode === 'otp' && styles.modeTabTextActive]}>
                  {t('login_tab_otp')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTabBtn, authMode === 'password' && styles.modeTabBtnActive]}
                onPress={() => {
                  setAuthMode('password');
                  setError(null);
                }}
              >
                <Text
                  style={[styles.modeTabText, authMode === 'password' && styles.modeTabTextActive]}
                >
                  {t('login_tab_password')}
                </Text>
              </TouchableOpacity>
            </View>

            {authMode === 'password' ? (
              <View>
                <Input
                  label={t('login_email_label')}
                  placeholder="devotee@example.com"
                  value={emailInput}
                  onChangeText={setEmailInput}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  leftIcon="mail-outline"
                  editable={!loading}
                />
                <Input
                  label={t('login_password_label')}
                  placeholder="••••••••"
                  value={passwordInput}
                  onChangeText={setPasswordInput}
                  secureTextEntry
                  leftIcon="lock-closed-outline"
                  editable={!loading}
                />
                <Button
                  title={t('login_signin_btn')}
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={loading}
                  onPress={handlePasswordLogin}
                  icon={<Ionicons name="log-in-outline" size={18} color={colors.textWhite} />}
                  style={{ marginTop: 10 }}
                />
              </View>
            ) : !otpSent ? (
              // Step 1: Optional Name + Mobile Number Input + Send OTP
              <View>
                <Input
                  label={t('login_name_label')}
                  placeholder={t('login_name_placeholder')}
                  value={fullName}
                  onChangeText={setFullName}
                  leftIcon="person-outline"
                  editable={!loading}
                />

                <View style={styles.phoneInputGroup}>
                  <Text style={styles.phoneLabel}>{t('login_mobile_label')}</Text>
                  <View style={styles.phoneInputRow}>
                    <View style={styles.countryCodeBadge}>
                      <Text style={styles.countryCodeText}>🇮🇳 +91</Text>
                    </View>
                    <TextInput
                      style={styles.phoneNumberInput}
                      placeholder="98220 12345"
                      placeholderTextColor={colors.textMuted}
                      value={phone}
                      onChangeText={(val) => {
                        const cleaned = val.replace(/[^0-9]/g, '').slice(0, 10);
                        setPhone(cleaned);
                        setError(null);
                      }}
                      keyboardType="phone-pad"
                      maxLength={10}
                      editable={!loading}
                    />
                  </View>
                </View>

                <View style={styles.infoRow}>
                  <Ionicons
                    name="chatbox-ellipses-outline"
                    size={15}
                    color={colors.goldDark}
                  />
                  <Text style={styles.infoRowText}>{t('login_sms_info')}</Text>
                </View>

                <Button
                  title={t('login_send_otp')}
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={loading}
                  onPress={handleSendOtp}
                  icon={
                    <Ionicons
                      name="paper-plane-outline"
                      size={18}
                      color={colors.textWhite}
                    />
                  }
                  style={{ marginTop: 16 }}
                />

                <TouchableOpacity
                  onPress={() => {
                    setError(null);
                    setShowWidget(true);
                  }}
                  disabled={loading}
                  activeOpacity={0.7}
                  style={{ marginTop: 14, alignItems: 'center', paddingVertical: 4 }}
                >
                  <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600' }}>
                    {t('login_widget_btn')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              // Step 2: 4-Digit Mobile SMS OTP Verification
              <View>
                <View style={styles.verifyTargetBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.verifyTargetLabel}>SMS:</Text>
                    <Text style={styles.verifyTargetEmail}>{maskPhone(`+91${phone}`)}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      if (loading) return;
                      setOtpSent(false);
                      setOtp('');
                      setReqId(undefined);
                      setError(null);
                      setSuccess(null);
                    }}
                    style={styles.editTargetBtn}
                    disabled={loading}
                  >
                    <Ionicons name="pencil" size={13} color={colors.primary} />
                    <Text style={styles.editTargetBtnText}>{t('login_change')}</Text>
                  </TouchableOpacity>
                </View>

                <Input
                  label={t('login_enter_otp')}
                  placeholder="• • • •"
                  value={otp}
                  onChangeText={(val) => {
                    setOtp(val.replace(/[^0-9]/g, ''));
                    setError(null);
                  }}
                  keyboardType="number-pad"
                  maxLength={4}
                  leftIcon="lock-closed-outline"
                  style={styles.otpInputText}
                  editable={!loading}
                  autoFocus
                />

                <Button
                  title={t('login_verify_otp')}
                  variant="primary"
                  size="lg"
                  loading={loading}
                  disabled={loading}
                  onPress={handleVerifyOtp}
                  icon={<Ionicons name="arrow-forward" size={18} color={colors.textWhite} />}
                  style={{ marginTop: 12 }}
                />

                {/* Resend Action Row */}
                <View style={styles.otpActionsRow}>
                  {cooldown > 0 ? (
                    <View style={styles.cooldownWrap}>
                      <Ionicons name="time-outline" size={14} color={colors.textLight} />
                      <Text style={styles.cooldownText}>
                        {t('login_resend_in', { sec: cooldown })}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      onPress={handleResendOtp}
                      disabled={loading}
                      style={styles.resendBtn}
                    >
                      <Ionicons name="refresh" size={14} color={colors.primary} />
                      <Text style={styles.resendLink}>{t('login_resend_btn')}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          </View>

          {/* Trust Footnote */}
          <View style={styles.footerTrust}>
            <Ionicons name="shield-checkmark" size={14} color={colors.success} />
            <Text style={styles.footerTrustText}>
              End-to-End Secure • Vedic Gurukul Certified • 100% Shuddh Samagri
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Official MSG91 DefaultWidget Modal */}
      <DefaultWidget
        visible={showWidget}
        onClose={() => setShowWidget(false)}
        onCompletion={handleVerificationComplete}
        widgetId={MSG91_WIDGET_ID}
        tokenAuth={MSG91_TOKEN_AUTH}
        theme="light"
        primaryColor={colors.primary}
        primaryButtonTextColor="#FFFFFF"
        matchBorderToPrimaryColor={true}
        defaultVerificationType="mobile"
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    backgroundColor: colors.card,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  mantraText: {
    fontSize: 13,
    color: colors.goldDark,
    fontWeight: '700',
    marginTop: 8,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginTop: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
    paddingHorizontal: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDE8E8',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#F8B4B4',
  },
  errorBoxText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.error,
    fontWeight: '600',
    lineHeight: 18,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DEF7EC',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#BCF0DA',
  },
  successBoxText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.success,
    fontWeight: '600',
    lineHeight: 18,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  phoneInputGroup: {
    marginBottom: 16,
  },
  phoneLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: '#FAFAF8',
    overflow: 'hidden',
  },
  countryCodeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 13,
    backgroundColor: '#F0ECE4',
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  countryCodeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  phoneNumberInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: 1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF9F0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FEEBC8',
  },
  infoRowText: {
    flex: 1,
    fontSize: 11.5,
    color: colors.textLight,
    lineHeight: 16,
  },
  verifyTargetBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF9F0',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FEEBC8',
  },
  verifyTargetLabel: {
    fontSize: 11,
    color: colors.textLight,
    marginBottom: 2,
  },
  verifyTargetEmail: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  editTargetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
  },
  editTargetBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  otpInputText: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 8,
    textAlign: 'center',
    color: colors.primary,
  },
  otpActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  cooldownWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cooldownText: {
    fontSize: 12,
    color: colors.textLight,
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  resendLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  footerTrust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
  },
  footerTrustText: {
    fontSize: 10.5,
    color: colors.textLight,
    textAlign: 'center',
  },
  modeTabsRow: {
    flexDirection: 'row',
    backgroundColor: '#F5EFE6',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  modeTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeTabBtnActive: {
    backgroundColor: colors.primary,
  },
  modeTabText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.textLight,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
  },
});
