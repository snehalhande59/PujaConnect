import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';
import { APP_IMAGES, resolveRashiGemstoneImage } from '../../theme/culturalAssets';

function resolveFeedImageSource(post: any) {
  // Use Admin-uploaded custom image if it's a data URI or non-vercel external URL
  if (post?.coverImage && /^data:image\//i.test(String(post.coverImage))) {
    return { uri: post.coverImage };
  }
  const cat = String(post?.category || '').toLowerCase();
  const title = String(post?.title || '').toLowerCase();
  if (cat.includes('panchang')) return APP_IMAGES.vedicPanchang;
  if (cat.includes('horoscope')) return APP_IMAGES.vedicRashis;
  if (cat.includes('mantra')) return APP_IMAGES.devsutraMudra;
  if (cat.includes('astrology')) return resolveRashiGemstoneImage(title);
  if (title.includes('satyanarayan')) return APP_IMAGES.satyanarayan;
  if (title.includes('griha') || title.includes('bhoomi')) return APP_IMAGES.grihaPravesh;
  if (title.includes('ganesh') || title.includes('ganpati')) return APP_IMAGES.ganpatiHawan;
  if (title.includes('rudra') || title.includes('mahadev')) return APP_IMAGES.rudrabhishek;
  if (title.includes('lakshmi') || title.includes('diwali')) return APP_IMAGES.lakshmiPuja;
  if (title.includes('vastu') || title.includes('vaastu')) return APP_IMAGES.vaastuShanti;
  if (title.includes('mrityunjaya')) return APP_IMAGES.mahamrityunjaya;
  if (title.includes('navgraha') || title.includes('kalsarpa')) return APP_IMAGES.navgrahShanti;
  if (title.includes('tulsi')) return APP_IMAGES.tulsiPuja;
  if (title.includes('hanuman')) return APP_IMAGES.hanumanPuja;
  if (title.includes('akshaya')) return APP_IMAGES.akshayaTritiya;
  if (title.includes('ambabai') || title.includes('durga')) return APP_IMAGES.ambabaiPuja;
  if (title.includes('daily') || title.includes('devpuja')) return APP_IMAGES.dailyDevpuja;
  if (post?.coverImage && /^https?:\/\//i.test(String(post.coverImage))) {
    return { uri: post.coverImage };
  }
  return APP_IMAGES.templeVaranasi;
}

interface FeedScreenProps {
  onOpenDrawer?: () => void;
  onOpenNotifications?: () => void;
  onSelectCity?: () => void;
  selectedCity?: string;
}

const FEED_CATEGORIES = [
  'All',
  'Daily Horoscope',
  'Festivals & Vrat',
  'Spiritual Articles',
  "Today's Puja",
  'Daily Mantra',
  'Panchang & Muhurat',
  'Astrology Tips',
  'Devotional Videos',
];

export const FeedScreen: React.FC<FeedScreenProps> = ({
  onOpenDrawer,
  onOpenNotifications,
  onSelectCity,
  selectedCity = 'Pune',
}) => {
  const insets = useSafeAreaInsets();
  const headerPaddingTop =
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : Math.max(insets.top, 20) + 6;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadFeed = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.getFeedPosts({
        category: selectedCategory,
        search: searchQuery,
      });
      setPosts(Array.isArray(res?.items) ? res.items : []);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadFeed(); }} />}
      >
        <Text style={styles.pageTitle}>DevSutra Feed</Text>
        <Text style={styles.pageSub}>Panchang, Daily Mantras, Pujas & Vedic Wisdom</Text>

        <View style={styles.searchRow}>
          <Ionicons name="search" size={16} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search articles, mantras, pujas..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {FEED_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[styles.catChip, selectedCategory === cat && styles.catChipActive]}
            >
              <Text style={[styles.catText, selectedCategory === cat && styles.catTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 28 }} />
        ) : posts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="book-outline" size={38} color="#B45309" />
            <Text style={styles.emptyTitle}>No feed posts found</Text>
            <Text style={styles.emptySub}>Try another category or search term.</Text>
          </View>
        ) : (
          posts.map((post) => {
            const isExpanded = expandedId === post.id;
            const isSaved = Boolean(bookmarks[post.id]);
            return (
              <View key={post.id} style={styles.postCard}>
                <Image source={resolveFeedImageSource(post)} style={styles.coverImg} resizeMode="cover" />
                <View style={styles.postBody}>
                  <View style={styles.badgeRow}>
                    <Text style={styles.catBadge}>{post.category}</Text>
                    <Text style={styles.dateText}>{post.publishedAt}</Text>
                  </View>
                  <Text style={styles.postTitle}>{post.title}</Text>
                  <Text style={styles.postDesc} numberOfLines={isExpanded ? undefined : 2}>
                    {isExpanded ? post.content || post.shortDescription : post.shortDescription}
                  </Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity onPress={() => setExpandedId(isExpanded ? null : post.id)}>
                      <Text style={styles.readMore}>{isExpanded ? 'Show Less' : 'Read More →'}</Text>
                    </TouchableOpacity>
                    <View style={{ flexDirection: 'row', gap: 14 }}>
                      <TouchableOpacity
                        onPress={() => setBookmarks((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}
                      >
                        <Ionicons
                          name={isSaved ? 'bookmark' : 'bookmark-outline'}
                          size={19}
                          color={isSaved ? colors.primary : '#64748B'}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => Share.share({ message: `${post.title}\n\n${post.shortDescription}` })}
                      >
                        <Ionicons name="share-social-outline" size={19} color="#64748B" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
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
  pageSub: { fontSize: 12, color: '#92400E', marginBottom: 12 },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 },
  searchInput: { flex: 1, paddingVertical: 9, paddingLeft: 8, fontSize: 13, color: '#0F172A' },
  catChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', marginRight: 8 },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  catTextActive: { color: '#FFFFFF', fontWeight: '700' },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: '#F3E8D6' },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A', marginTop: 10 },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center', marginTop: 4 },
  postCard: { backgroundColor: '#FFFFFF', borderRadius: 14, marginBottom: 12, borderWidth: 1, borderColor: '#F3E8D6', overflow: 'hidden' },
  coverImg: { width: '100%', height: 150 },
  postBody: { padding: 14 },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  catBadge: { fontSize: 10, fontWeight: '800', color: '#92400E', backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  dateText: { fontSize: 11, color: '#94A3B8' },
  postTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginBottom: 4 },
  postDesc: { fontSize: 12, color: '#475569', lineHeight: 18 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  readMore: { fontSize: 12, fontWeight: '800', color: colors.primary },
});
