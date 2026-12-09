import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import {
  Puja,
  PujaCategory,
  PanditProfile,
  PanditDocument,
  Product,
  Cart,
  Booking,
  Order,
  Address,
} from '../types';

declare const process: any;
declare const __DEV__: boolean;

export const PRODUCTION_API_URL = 'https://pujaconnect-api-he9b.onrender.com/api/v1';
export const LOCAL_API_PORT = 3001;

/**
 * Dynamic host determination:
 * 1. Default to live HTTPS production Render API URL for standalone and production builds.
 * 2. Works anywhere on any network (mobile cellular data, home Wi-Fi, office Wi-Fi).
 * 3. Local emulator / LAN IP is only used during local development if EXPO_PUBLIC_USE_LOCAL_API === 'true'.
 */
export const getApiBaseUrl = (): string => {
  // 1. Explicit HTTPS production URL in environment variable
  if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) {
    const envUrl = process.env.EXPO_PUBLIC_API_URL.trim();
    if (envUrl.startsWith('https://')) {
      return envUrl;
    }
  }

  // 2. Local dev mode only when explicitly requested
  if (typeof __DEV__ !== 'undefined' && __DEV__ && process.env?.EXPO_PUBLIC_USE_LOCAL_API === 'true') {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any)?.manifest?.debuggerHost ||
      (Constants as any)?.manifest2?.extra?.expoGo?.debuggerHost;

    if (hostUri) {
      const hostIp = hostUri.split(':')[0];
      if (hostIp && hostIp !== 'localhost' && hostIp !== '127.0.0.1') {
        return `http://${hostIp}:${LOCAL_API_PORT}/api/v1`;
      }
    }

    if (Platform.OS === 'android') {
      return `http://10.0.2.2:${LOCAL_API_PORT}/api/v1`;
    }

    return `http://127.0.0.1:${LOCAL_API_PORT}/api/v1`;
  }

  // 3. Fallback to app.json extra.apiUrl if valid HTTPS
  const extraUrl = Constants.expoConfig?.extra?.apiUrl;
  if (extraUrl && typeof extraUrl === 'string' && extraUrl.trim().startsWith('https://')) {
    return extraUrl.trim();
  }

  // 4. Default to live production Render API URL
  return PRODUCTION_API_URL;
};

export const API_BASE_URL = getApiBaseUrl();

// Storage keys
const TOKEN_KEY = 'devsutra_auth_token';
const USER_KEY = 'devsutra_user_profile';
const BOOKINGS_KEY = 'devsutra_local_bookings';

// In-memory fallback for platforms where SecureStore is not accessible
let memoryToken: string | null = null;
let memoryUser: any = null;
let memoryBookings: Booking[] = [];

export const storage = {
  async setToken(token: string) {
    memoryToken = token;
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(TOKEN_KEY, token);
      } else if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(TOKEN_KEY, token);
      }
    } catch (e) {
      // Fallback in memory
    }
  },

  async getToken(): Promise<string | null> {
    if (memoryToken) return memoryToken;
    try {
      if (Platform.OS !== 'web') {
        const stored = await SecureStore.getItemAsync(TOKEN_KEY);
        if (stored) {
          memoryToken = stored;
          return stored;
        }
      } else if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(TOKEN_KEY);
        if (stored) {
          memoryToken = stored;
          return stored;
        }
      }
    } catch (e) {
      // ignore
    }
    return memoryToken;
  },

  async setUser(user: any) {
    // If logging in as a different user, purge prior in-memory bookings
    if (memoryUser && user && memoryUser.id !== user.id) {
      memoryBookings = [];
      try {
        if (Platform.OS !== 'web') {
          await SecureStore.deleteItemAsync(BOOKINGS_KEY);
        }
      } catch (e) {
        // ignore
      }
    }
    memoryUser = user;
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
      } else if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(USER_KEY, JSON.stringify(user));
      }
    } catch (e) {
      // ignore
    }
  },

  async getUser(): Promise<any | null> {
    if (memoryUser) return memoryUser;
    try {
      if (Platform.OS !== 'web') {
        const stored = await SecureStore.getItemAsync(USER_KEY);
        if (stored) {
          memoryUser = JSON.parse(stored);
          return memoryUser;
        }
      } else if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(USER_KEY);
        if (stored) {
          memoryUser = JSON.parse(stored);
          return memoryUser;
        }
      }
    } catch (e) {
      // ignore
    }
    return memoryUser;
  },

  async saveBooking(booking: Booking) {
    const currentUser = await this.getUser().catch(() => null);
    const enrichedBooking = {
      ...booking,
      _savedUserId: currentUser?.id,
      _savedUserPhone: currentUser?.phoneNumber,
    };
    memoryBookings = [enrichedBooking, ...memoryBookings.filter((b) => b.id !== booking.id)];
    try {
      if (Platform.OS !== 'web') {
        const key = currentUser?.id ? `${BOOKINGS_KEY}_${currentUser.id}` : BOOKINGS_KEY;
        await SecureStore.setItemAsync(key, JSON.stringify(memoryBookings));
      }
    } catch (e) {
      // ignore
    }
  },

  async updateBookingStatus(id: string, status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'REJECTED') {
    await this.getLocalBookings();
    memoryBookings = memoryBookings.map((b) => (b.id === id ? { ...b, status } : b));
    try {
      const currentUser = await this.getUser().catch(() => null);
      if (Platform.OS !== 'web') {
        const key = currentUser?.id ? `${BOOKINGS_KEY}_${currentUser.id}` : BOOKINGS_KEY;
        await SecureStore.setItemAsync(key, JSON.stringify(memoryBookings));
      }
    } catch (e) {
      // ignore
    }
  },

  async getLocalBookings(): Promise<Booking[]> {
    const currentUser = await this.getUser().catch(() => null);
    if (!currentUser) return [];

    try {
      if (Platform.OS !== 'web') {
        const key = currentUser?.id ? `${BOOKINGS_KEY}_${currentUser.id}` : BOOKINGS_KEY;
        const stored = await SecureStore.getItemAsync(key);
        if (stored) {
          memoryBookings = JSON.parse(stored);
        }
      }
    } catch (e) {
      // ignore
    }

    // STRICT CUSTOMER VERIFICATION: Only return bookings belonging explicitly to the active customer
    const curPhone = currentUser?.phoneNumber ? currentUser.phoneNumber.replace(/\D/g, '') : null;
    const curId = currentUser?.id;

    return (memoryBookings || []).filter((b: any) => {
      if (!b) return false;
      if (b._savedUserId && curId && b._savedUserId === curId) return true;
      const bUserId = b.customerProfile?.userId || (b.customerProfile as any)?.user?.id;
      if (curId && bUserId && bUserId === curId) return true;
      const bPhone = b.customerProfile?.user?.phoneNumber
        ? b.customerProfile.user.phoneNumber.replace(/\D/g, '')
        : (b.customerPhone ? b.customerPhone.replace(/\D/g, '') : null);
      if (curPhone && bPhone && (curPhone.includes(bPhone) || bPhone.includes(curPhone))) return true;
      return false;
    });
  },

  async clear() {
    const prevUserId = memoryUser?.id;
    memoryToken = null;
    memoryUser = null;
    memoryBookings = [];
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        await SecureStore.deleteItemAsync(USER_KEY);
        await SecureStore.deleteItemAsync(BOOKINGS_KEY);
        if (prevUserId) {
          await SecureStore.deleteItemAsync(`${BOOKINGS_KEY}_${prevUserId}`);
        }
      } else if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(USER_KEY);
      }
    } catch (e) {
      // ignore
    }
  },
};

// Helper to perform fetch with timeout to prevent hanging connections
function fetchWithTimeout(
  url: string,
  options: RequestInit,
  headers: Record<string, string>,
  timeoutMs: number = 45000,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  return fetch(url, {
    ...options,
    headers,
    signal: controller.signal,
  }).finally(() => clearTimeout(timeoutId));
}

async function handleApiResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : payload.message || `Request failed with status ${response.status}`;
    const err: any = new Error(errorMsg);
    err.isApiError = true;
    err.status = response.status;
    throw err;
  }

  // NestJS TransformInterceptor wraps in { success: true, data: ... }
  if (payload.data !== undefined) {
    return payload.data?.data !== undefined ? payload.data.data : payload.data;
  }

  return payload as T;
}

// Production HTTPS API fetch wrapper (supports any Wi-Fi network and Cellular Mobile Data worldwide)
async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await storage.getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // 45s timeout handles cloud cold-starts comfortably across Mobile Data and Wi-Fi
  const timeoutMs = 45000;
  const baseUrl = getApiBaseUrl();
  const targetUrl = `${baseUrl}${endpoint}`;

  try {
    const response = await fetchWithTimeout(targetUrl, options, headers, timeoutMs);
    return await handleApiResponse<T>(response);
  } catch (err: any) {
    // If the server answered with an HTTP validation or business error, return it immediately
    if (err?.isApiError) {
      throw err;
    }

    if (err?.name === 'AbortError') {
      throw new Error(
        'Connecting to DevSutra cloud server timed out. If the server is waking up, please retry in a few moments.',
      );
    }

    const isNetworkErr =
      err?.message?.includes('SocketException') ||
      err?.message?.includes('Connection reset') ||
      err?.message?.includes('Network request failed') ||
      err?.message?.includes('fetch failed') ||
      err?.message?.includes('Failed to fetch') ||
      err?.message?.includes('Network Error');

    if (isNetworkErr) {
      throw new Error(
        'Unable to connect to DevSutra servers. Please check your internet connection (Wi-Fi or Mobile Data) and try again.',
      );
    }

    throw new Error(
      err?.message || 'Unable to connect to DevSutra servers. Please try again.',
    );
  }
}

// -------------------------------------------------------------
// API CLIENT METHODS
// -------------------------------------------------------------

export const api = {
  // --- AUTHENTICATION ---
  async loginCustomer(email: string, password: string) {
    const res = await apiRequest('/auth/customer/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    if (res.token && res.user) {
      await storage.setToken(res.token);
      await storage.setUser(res.user);
    }
    return res;
  },

  async sendCustomerOtp(identifier: string, channel: 'email' | 'sms' = 'email') {
    const trimmed = identifier.trim();
    const isEmail = trimmed.includes('@');
    const resolvedChannel = channel || (isEmail ? 'email' : 'sms');

    const body: Record<string, any> = {
      identifier: trimmed,
      channel: resolvedChannel,
    };
    if (isEmail) {
      body.email = trimmed;
    } else {
      body.phoneNumber = trimmed;
    }

    return apiRequest('/auth/customer/send-otp', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async verifyCustomerOtp(
    identifier: string,
    otp: string,
    fullName?: string,
    reqId?: string,
  ) {
    const trimmed = identifier.trim();
    const isEmail = trimmed.includes('@');

    const body: Record<string, any> = {
      identifier: trimmed,
      channel: isEmail ? 'email' : 'sms',
      otp: otp.trim(),
    };
    if (isEmail) {
      body.email = trimmed;
    } else {
      body.phoneNumber = trimmed;
    }
    if (fullName && fullName.trim()) {
      body.fullName = fullName.trim();
    }
    if (reqId && reqId.trim()) {
      body.reqId = reqId.trim();
    }

    const res = await apiRequest('/auth/customer/verify-otp', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (res.token && res.user) {
      await storage.setToken(res.token);
      await storage.setUser(res.user);
    }
    return res;
  },

  async verifyCustomerWidgetToken(
    phoneNumber: string,
    accessToken: string,
    fullName?: string,
  ) {
    const trimmedPhone = phoneNumber.trim();
    const body: Record<string, any> = {
      phoneNumber: trimmedPhone,
      accessToken: accessToken.trim(),
    };
    if (fullName && fullName.trim()) {
      body.fullName = fullName.trim();
    }

    const res = await apiRequest('/auth/customer/verify-widget-token', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (res.token && res.user) {
      await storage.setToken(res.token);
      await storage.setUser(res.user);
    }
    return res;
  },

  async registerCustomer(params: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
  }) {
    const res = await apiRequest('/auth/customer/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    if (res.token && res.user) {
      await storage.setToken(res.token);
      await storage.setUser(res.user);
    }
    return res;
  },

  async loginPandit(email: string, password: string) {
    const res = await apiRequest('/auth/pandit/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    if (res.token && res.user) {
      await storage.setToken(res.token);
      await storage.setUser(res.user);
    }
    return res;
  },

  async registerPandit(params: {
    email: string;
    password: string;
    phoneNumber: string;
    fullName: string;
    experienceYears?: number;
    languages: string[];
    specializations: string[];
    city: string;
    state: string;
    bio?: string;
    basePrice?: number;
  }) {
    const res = await apiRequest('/auth/pandit/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    if (res.token && res.user) {
      await storage.setToken(res.token);
      await storage.setUser(res.user);
    }
    return res;
  },

  async getMe() {
    return apiRequest('/auth/me');
  },

  async logout() {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch (e) {
      // continue local cleanup
    }
    await storage.clear();
  },

  // --- CATEGORIES & PUJAS ---
  async getCategories(): Promise<PujaCategory[]> {
    return apiRequest<PujaCategory[]>('/categories');
  },

  async getPujas(params?: { categoryId?: string; search?: string }): Promise<Puja[]> {
    const query = new URLSearchParams();
    if (params?.categoryId) query.append('categoryId', params.categoryId);
    if (params?.search) query.append('search', params.search);
    const qs = query.toString();
    return apiRequest<Puja[]>(`/pujas${qs ? `?${qs}` : ''}`);
  },

  async getPujaDetails(idOrSlug: string): Promise<Puja> {
    return apiRequest<Puja>(`/pujas/${idOrSlug}`);
  },

  async getPujaMuhurat(city = 'Pune', date?: string): Promise<any> {
    const params = new URLSearchParams({ city });
    if (date) params.append('date', date);
    return apiRequest<any>(`/pujas/muhurat?${params.toString()}`);
  },

  // --- PANDITS MARKETPLACE ---
  async getVerifiedPandits(params?: {
    city?: string;
    search?: string;
    specialization?: string;
    language?: string;
    pujaId?: string;
    date?: string;
    timeSlot?: string;
  }): Promise<PanditProfile[]> {
    const query = new URLSearchParams();
    if (params?.city) query.append('city', params.city);
    if (params?.search) query.append('search', params.search);
    if (params?.specialization) query.append('specialization', params.specialization);
    if (params?.language) query.append('language', params.language);
    if (params?.pujaId) query.append('pujaId', params.pujaId);
    if (params?.date) query.append('date', params.date);
    if (params?.timeSlot) query.append('timeSlot', params.timeSlot);
    const qs = query.toString();
    return apiRequest<PanditProfile[]>(`/pandits${qs ? `?${qs}` : ''}`);
  },

  async getPandits(params?: {
    city?: string;
    search?: string;
    specialization?: string;
    language?: string;
    pujaId?: string;
    date?: string;
    timeSlot?: string;
  }): Promise<PanditProfile[]> {
    return this.getVerifiedPandits(params);
  },

  async getPanditAvailability(panditId: string, date: string) {
    return apiRequest<any>(
      `/availability/pandit/${encodeURIComponent(panditId)}?date=${encodeURIComponent(date)}`,
    );
  },

  // --- PERSONALIZED MY HOROSCOPE & KUNDALI ---
  async getMyHoroscope(lang?: string) {
    const qs = lang ? `?lang=${encodeURIComponent(lang)}` : '';
    return apiRequest<any>(`/horoscope/me${qs}`);
  },

  async translateTexts(texts: string[], targetLang: string): Promise<{ lang: string; translations: string[] }> {
    return apiRequest<{ lang: string; translations: string[] }>('/horoscope/translate', {
      method: 'POST',
      body: JSON.stringify({ texts, targetLang }),
    });
  },

  async saveBirthDetails(
    params: {
      birthDate: string;
      birthTime: string;
      birthPlace: string;
      birthLatitude?: number;
      birthLongitude?: number;
      gender?: string;
      fullName?: string;
    },
    lang?: string,
  ) {
    const q = lang ? `?lang=${encodeURIComponent(lang)}` : '';
    return apiRequest<any>(`/horoscope/birth-details${q}`, {
      method: 'PUT',
      body: JSON.stringify(params),
    });
  },

  async calculateKundaliMatching(params: {
    person1Name: string;
    person1BirthDate: string;
    person1BirthTime: string;
    person1BirthPlace: string;
    person2Name: string;
    person2BirthDate: string;
    person2BirthTime: string;
    person2BirthPlace: string;
  }) {
    return apiRequest<any>('/horoscope/kundali-matching', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async getKundaliMatchingHistory() {
    return apiRequest<any[]>('/horoscope/kundali-matching/history');
  },

  async deleteKundaliMatchingReport(id: string) {
    return apiRequest<{ deleted: boolean; id: string }>(`/horoscope/kundali-matching/${id}`, {
      method: 'DELETE',
    });
  },

  async getWalletSummary() {
    return apiRequest<any>('/wallet/summary');
  },

  async getWalletTransactions(params?: { search?: string; type?: string; status?: string; page?: number }) {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.type) q.set('type', params.type);
    if (params?.status) q.set('status', params.status);
    if (params?.page) q.set('page', String(params.page));
    const qs = q.toString();
    return apiRequest<any>(`/wallet/transactions${qs ? `?${qs}` : ''}`);
  },

  async getWalletRefunds() {
    return apiRequest<any[]>('/wallet/refunds');
  },

  async getWalletRewards() {
    return apiRequest<any>('/wallet/rewards');
  },

  async getFeedPosts(params?: { category?: string; search?: string; page?: number }) {
    const q = new URLSearchParams();
    if (params?.category) q.set('category', params.category);
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    const qs = q.toString();
    return apiRequest<any>(`/feed${qs ? `?${qs}` : ''}`);
  },

  async analyzePalmReading(params: {
    fullName: string;
    birthDate: string;
    language: string;
    leftImageBase64: string;
    rightImageBase64: string;
  }) {
    return apiRequest<any>('/horoscope/palm-reading', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async getPalmReadingHistory() {
    return apiRequest<any[]>('/horoscope/palm-reading/history');
  },

  async dispatchDailyHoroscopeSms() {
    return apiRequest<any>('/horoscope/daily-sms/dispatch', { method: 'POST' });
  },

  async getDailySmsLogs() {
    return apiRequest<any[]>('/horoscope/daily-sms/logs');
  },

  async selectHoroscopeRecommendation(logId: string) {
    return apiRequest<any>(`/horoscope/recommendations/${encodeURIComponent(logId)}/select`, {
      method: 'POST',
    });
  },

  async previewBookingPrice(params: {
    pujaId: string;
    panditProfileId?: string;
    pujaKitId?: string;
    includeSamagri?: boolean;
    couponCode?: string;
  }) {
    return apiRequest<any>('/bookings/preview-price', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async getPanditDetails(id: string): Promise<PanditProfile> {
    return apiRequest<PanditProfile>(`/pandits/${id}`);
  },

  // --- PANDIT PORTAL (AUTHENTICATED) ---
  async getMyPanditProfile(): Promise<PanditProfile> {
    return apiRequest<PanditProfile>('/pandits/me/profile');
  },

  async getMyPanditDocuments(): Promise<PanditDocument[]> {
    return apiRequest<PanditDocument[]>('/pandits/me/documents');
  },

  async uploadPanditDocument(formData: FormData): Promise<PanditDocument> {
    const token = await storage.getToken();
    const response = await fetch(`${API_BASE_URL}/pandits/me/documents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.message || 'Document upload failed.');
    }
    return payload.data?.data || payload.data;
  },

  async deletePanditDocument(id: string) {
    return apiRequest(`/pandits/me/documents/${id}`, { method: 'DELETE' });
  },

  async resubmitPanditVerification(): Promise<PanditProfile> {
    return apiRequest<PanditProfile>('/pandits/me/resubmit', { method: 'POST' });
  },

  // --- BOOKINGS ---
  async createBooking(params: {
    pujaId: string;
    panditProfileId: string;
    pujaKitId?: string;
    recommendationLogId?: string;
    couponCode?: string;
    pujaDate: string;
    pujaTimeSlot: string;
    pujaLanguage: string;
    venueAddress: string;
    city: string;
    pincode: string;
    includeSamagri?: boolean;
    pujaFee?: number;
    samagriFee?: number;
    platformFee?: number;
    discountAmount?: number;
    totalAmount?: number;
    specialInstructions?: string;
    customerName?: string;
    customerPhone?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    transactionId?: string;
  }): Promise<Booking> {
    return apiRequest<Booking>('/bookings', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async getMyCustomerBookings(): Promise<Booking[]> {
    return this.getMyBookings();
  },

  async getMyBookings(): Promise<Booking[]> {
    const currentUser = await storage.getUser().catch(() => null);
    if (!currentUser) return [];
    const serverBookings = await apiRequest<Booking[]>('/bookings/my');
    return Array.isArray(serverBookings) ? serverBookings : [];
  },

  async getMyPanditBookings(): Promise<Booking[]> {
    return apiRequest<Booking[]>('/bookings/pandit');
  },

  async getBookingDetails(id: string): Promise<Booking> {
    return apiRequest<Booking>(`/bookings/${id}`);
  },

  async acceptBooking(id: string): Promise<Booking> {
    return apiRequest<Booking>(`/bookings/${id}/accept`, { method: 'PATCH' });
  },

  async rejectBooking(id: string, reason?: string): Promise<Booking> {
    return apiRequest<Booking>(`/bookings/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    });
  },

  async cancelBooking(id: string, reason?: string): Promise<Booking> {
    try {
      const res = await apiRequest<Booking>(`/bookings/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      });
      await storage.updateBookingStatus(id, 'CANCELLED');
      return res;
    } catch (e) {
      // If server is offline or rejected because of local id, still update local storage so user sees it in Cancelled tab
      await storage.updateBookingStatus(id, 'CANCELLED');
      return { id, status: 'CANCELLED' } as any;
    }
  },

  // --- STORE & PRODUCTS ---
  async getProducts(params?: {
    productType?: string;
    category?: string;
    subCategory?: string;
    planet?: string;
    rashi?: string;
    search?: string;
    sort?: string;
  }): Promise<Product[]> {
    const query = new URLSearchParams();
    if (params?.productType) query.append('productType', params.productType);
    if (params?.category) query.append('category', params.category);
    if (params?.subCategory) query.append('subCategory', params.subCategory);
    if (params?.planet) query.append('planet', params.planet);
    if (params?.rashi) query.append('rashi', params.rashi);
    if (params?.search) query.append('search', params.search);
    if (params?.sort) query.append('sort', params.sort);
    const qs = query.toString();
    return apiRequest<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  },

  async getRashiGemstones(): Promise<{ disclosure: string; rashis: any[] }> {
    return apiRequest<{ disclosure: string; rashis: any[] }>('/products/rashis');
  },

  async getProductDetails(idOrSlug: string): Promise<Product> {
    return apiRequest<Product>(`/products/${idOrSlug}`);
  },

  // --- CART ---
  async getCart(): Promise<Cart> {
    return apiRequest<Cart>('/cart');
  },

  async addToCart(productId: string, quantity: number = 1, variantId?: string): Promise<Cart> {
    return apiRequest<Cart>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity, ...(variantId ? { variantId } : {}) }),
    });
  },

  async getWishlist(): Promise<any[]> {
    return apiRequest<any[]>('/products/wishlist/me');
  },

  async addToWishlist(productId: string): Promise<any[]> {
    return apiRequest<any[]>(`/products/${productId}/wishlist`, { method: 'POST' });
  },

  async removeFromWishlist(productId: string): Promise<any[]> {
    return apiRequest<any[]>(`/products/${productId}/wishlist`, { method: 'DELETE' });
  },

  async updateCartItem(id: string, quantity: number): Promise<Cart> {
    return apiRequest<Cart>(`/cart/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
  },

  async updateCartItemVariant(id: string, variantId: string): Promise<Cart> {
    return apiRequest<Cart>(`/cart/items/${id}/variant`, {
      method: 'PATCH',
      body: JSON.stringify({ variantId }),
    });
  },

  async removeCartItem(id: string): Promise<Cart> {
    return apiRequest<Cart>(`/cart/items/${id}`, { method: 'DELETE' });
  },

  async clearCart() {
    return apiRequest('/cart/clear', { method: 'DELETE' });
  },

  // --- ORDERS & STORE RAZORPAY PAYMENTS ---
  async createOrder(
    shippingAddressId?: string,
    paymentDetails?: any,
    items?: Array<{ productId: string; variantId?: string; quantity: number }>,
    couponCode?: string,
  ): Promise<Order> {
    return apiRequest<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify({ shippingAddressId, paymentDetails, items, couponCode }),
    });
  },

  async createStorePaymentOrder(orderId: string): Promise<any> {
    return apiRequest<any>('/payments/orders/create-order', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
    });
  },

  async verifyStorePayment(payload: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<any> {
    return apiRequest<any>('/payments/orders/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getMyOrders(): Promise<Order[]> {
    return apiRequest<Order[]>('/orders/my');
  },

  // --- CUSTOMER PROFILE & ADDRESSES ---
  async getCustomerProfile() {
    return apiRequest('/customers/me');
  },

  async updateCustomerProfile(data: { firstName?: string; lastName?: string; city?: string; state?: string }) {
    return apiRequest('/customers/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  async getAddresses(): Promise<Address[]> {
    return apiRequest<Address[]>('/customers/addresses');
  },

  async addAddress(params: {
    fullName: string;
    phoneNumber: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
    isDefault?: boolean;
  }): Promise<Address> {
    return apiRequest<Address>('/customers/addresses', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async deleteAddress(id: string) {
    return apiRequest(`/customers/addresses/${id}`, { method: 'DELETE' });
  },

  // --- REVIEWS & RATINGS ---
  async submitReview(data: {
    bookingId?: string;
    rating: number;
    comment?: string;
    panditProfileId?: string;
    authorName?: string;
  }) {
    return apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getPublicReviews(panditProfileId?: string) {
    const qs = panditProfileId ? `?panditProfileId=${panditProfileId}` : '';
    return apiRequest(`/reviews/public${qs}`);
  },

  // --- PROMOTIONAL COUPONS & SPECIAL OFFERS ---
  async getActiveCoupons(): Promise<any[]> {
    return apiRequest<any[]>('/coupons/active');
  },

  async validateCoupon(code: string, amount: number): Promise<{
    valid: boolean;
    code: string;
    discountAmount: number;
    finalAmount: number;
    coupon: any;
  }> {
    return apiRequest('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, amount }),
    });
  },

  // --- SPIRITUAL JOURNEY, ASK A PANDIT, TEMPLE DIRECTORY & FESTIVALS ---
  async getMySpiritualJourney(status?: string) {
    const qs = status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest(`/spiritual/journey${qs}`);
  },

  async startPanditChat(panditId: string, message?: string) {
    return apiRequest('/spiritual/pandit-chat/start', {
      method: 'POST',
      body: JSON.stringify({ panditId, message }),
    });
  },

  async getMyPanditChats() {
    return apiRequest('/spiritual/pandit-chat/my');
  },

  async getPanditChatMessages(ticketId: string) {
    return apiRequest(`/spiritual/pandit-chat/${ticketId}/messages`);
  },

  async sendPanditChatMessage(ticketId: string, message: string) {
    return apiRequest(`/spiritual/pandit-chat/${ticketId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  },

  async getTemples(city?: string, search?: string) {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (search) params.set('search', search);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/spiritual/temples${qs}`);
  },

  async getFestivals(type?: string) {
    const qs = type && type !== 'All' ? `?type=${encodeURIComponent(type)}` : '';
    return apiRequest(`/spiritual/festivals${qs}`);
  },
};
