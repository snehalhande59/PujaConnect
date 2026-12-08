import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Platform,
  StatusBar,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';
import { Product, ProductVariant } from '../../types';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';

interface CustomerStoreScreenProps {
  onBack?: () => void;
  onNavigateCart: () => void;
}

const STORE_CATEGORIES = [
  'All (सर्व)',
  'रत्ने (Gemstones)',
  'रुद्राक्ष (Rudraksha)',
  'संपूर्ण पूजा किट्स (Kits & Combos)',
  'पवित्र द्रव्ये (Sacred Liquids)',
  'धूप व अगरबत्ती (Incense)',
  'पूजा भांडी (Utensils)',
  'हवन व यज्ञ (Havan Samagri)',
];

const RASHI_DISCLOSURE_DEFAULT =
  'Rashi-based gemstone associations are traditional astrological information. Personal gemstone suitability may depend on the complete birth chart and individual tradition.';

const COMPLETE_PUJA_KITS: Product[] = [
  {
    id: 'kit-satyanarayan',
    name: 'सत्यनारायण महापूजा संपूर्ण किट (ताट)',
    slug: 'satyanarayan-mahapuja-complete-kit',
    category: 'Kits & Combos',
    price: 1299,
    discountPrice: 1599,
    stockQuantity: 100,
    description: 'नारळ (श्रीफळ), ताजी फुले व दुर्वा, तांब्या-पितळी दिवा, शुद्ध पूजा तेल, वाती, हळद-कुंकू, अक्षता, सुपारी (५), विड्याची पाने, जानवे, अत्तर, भीमसेनी कापूर, अगरबत्ती, धूप, गंगाजल, पंचामृत घटक, रांगोळी सहित १००% शुद्ध पूजा थाळी.',
    images: ['https://images.unsplash.com/photo-1609358905581-e5382c45162a?auto=format&fit=crop&w=600&q=80'],
    isActive: true,
  },
  {
    id: 'kit-vastu-shanti',
    name: 'गृहप्रवेश व वास्तुशांती महापूजा किट',
    slug: 'griha-pravesh-vastu-shanti-kit',
    category: 'Kits & Combos',
    price: 2499,
    discountPrice: 2999,
    stockQuantity: 50,
    description: 'श्रीफळ नारळ (३), फुले-हार, पितळी समई व दिवा, शुद्ध गायीचे तूप, तीळ तेल, वाती, हळद-कुंकू, रांगोळी, नवग्रह धान्य, नवग्रह समिधा, गुग्गुळ, लोभान, कापूर, धूप, पंचरत्न, लाल कापड, कलश, गंगाजल सहित १००% शुद्ध किट.',
    images: ['https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80'],
    isActive: true,
  },
  {
    id: 'kit-rudrabhishek',
    name: 'महा रुद्राभिषेक विधी ताट व किट',
    slug: 'rudrabhishek-sacred-thali-kit',
    category: 'Kits & Combos',
    price: 1499,
    discountPrice: 1799,
    stockQuantity: 75,
    description: 'शुद्ध बेलपत्र (१०८), भस्म, चंदन, अत्तर, शुद्ध मध, गंगाजल, गायीचे दूध व तूप घटक, कापूर, दिवा, तीळ तेल, वाती, अक्षता, काळे तीळ, दुर्वा, धूप बत्ती, पंचामृत.',
    images: ['https://images.unsplash.com/photo-1620802051782-725fa33be063?auto=format&fit=crop&w=600&q=80'],
    isActive: true,
  },
  {
    id: 'kit-ganesh-puja',
    name: 'श्री गणेश व अथर्वशीर्ष संपूर्ण पूजा थाळी',
    slug: 'shri-ganesh-puja-thali-kit',
    category: 'Kits & Combos',
    price: 899,
    discountPrice: 1099,
    stockQuantity: 120,
    description: 'नारळ, दुर्वा (२१ जुड्या), लाल फुले, अष्टगंध, शेंदूर, हळद-कुंकू, मोदक साहित्य, कापसाची वस्त्रमाळ, अगरबत्ती, कापूर, तांब्याचा दिवा, शुद्ध तेल, विड्याची पाने, सुपारी.',
    images: ['https://images.unsplash.com/photo-1567591414240-e221371e7d23?auto=format&fit=crop&w=600&q=80'],
    isActive: true,
  },
  {
    id: 'kit-daily-combo',
    name: 'दैनिक नित्य पूजा साहित्य कॉम्बो (ताट)',
    slug: 'daily-nitya-puja-combo-thali',
    category: 'Kits & Combos',
    price: 499,
    discountPrice: 649,
    stockQuantity: 200,
    description: 'शुद्ध पूजा तेल (५०० मिली), फुलवाती व लांब वाती (१०० नग), भीमसेनी कापूर, सुवासिक अगरबत्ती, हळद-कुंकू-अक्षता डबी, रांगोळी, तांब्याची छोटी वाटी व आचमनी.',
    images: ['https://images.unsplash.com/photo-1596704017254-9b121068fb31?auto=format&fit=crop&w=600&q=80'],
    isActive: true,
  },
  {
    id: 'kit-havan-samidha',
    name: 'हवन व यज्ञ संपूर्ण समिधा किट',
    slug: 'sacred-havan-yagya-samidha-kit',
    category: 'Havan & Yagya',
    price: 999,
    discountPrice: 1299,
    stockQuantity: 60,
    description: 'पळस, आंबा, खैर समिधा, दशांग धूप, कापूर, १००% शुद्ध गायीचे तूप, नवग्रह लाकडे, लोभान व हविष्यान्न.',
    images: ['https://images.unsplash.com/photo-1609358905581-e5382c45162a?auto=format&fit=crop&w=600&q=80'],
    isActive: true,
  },
];

export const CustomerStoreScreen: React.FC<CustomerStoreScreenProps> = ({ onBack, onNavigateCart }) => {
  const { cart, itemCount, addToCart } = useCart();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const headerPaddingTop = Platform.OS === 'android'
    ? (StatusBar.currentHeight || 28) + 8
    : Math.max(insets.top, 20) + 6;

  const [products, setProducts] = useState<Product[]>([]);
  const [rashis, setRashis] = useState<any[]>([]);
  const [rashiDisclosure, setRashiDisclosure] = useState<string>(RASHI_DISCLOSURE_DEFAULT);
  const [selectedRashi, setSelectedRashi] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All (सर्व)');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  // Product / Gemstone Details Modal state
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailVariant, setDetailVariant] = useState<ProductVariant | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [detailImgIdx, setDetailImgIdx] = useState(0);
  const [imageZoomed, setImageZoomed] = useState(false);
  const [detailRashiNote, setDetailRashiNote] = useState<string | null>(null);

  const openProductDetail = (prod: Product, rashiLabel?: string) => {
    setDetailProduct(prod);
    const activeVariants = (prod.variants || []).filter((v) => v.isActive !== false);
    setDetailVariant(activeVariants[0] || null);
    setDetailQty(1);
    setDetailImgIdx(0);
    setImageZoomed(false);
    setDetailRashiNote(rashiLabel || null);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const isGemstoneCat = selectedCategory.includes('Gemstones');
      const isRudrakshaCat = selectedCategory.includes('Rudraksha');
      const categoryParam = isGemstoneCat || isRudrakshaCat
        ? undefined
        : selectedCategory.includes('Kits')
        ? 'Kits & Combos'
        : selectedCategory.includes('Liquids')
        ? 'Sacred Liquids'
        : selectedCategory.includes('Incense')
        ? 'Incense & Dhoop'
        : selectedCategory.includes('Utensils')
        ? 'Puja Utensils'
        : selectedCategory.includes('Havan')
        ? 'Havan & Yagya'
        : undefined;

      const [res, rashiRes] = await Promise.all([
        api.getProducts({
          productType: isGemstoneCat || selectedRashi ? 'GEMSTONE' : isRudrakshaCat ? 'RUDRAKSHA' : undefined,
          rashi: selectedRashi || undefined,
          search: searchQuery.trim() || undefined,
          category: categoryParam,
        }).catch(() => []),
        api.getRashiGemstones().catch(() => null),
      ]);

      if (Array.isArray(res)) {
        setProducts(res);
      }
      if (rashiRes?.rashis) {
        setRashis(rashiRes.rashis);
        if (rashiRes.disclosure) setRashiDisclosure(rashiRes.disclosure);
      }
    } catch (e) {
      console.warn('Error fetching products:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, selectedRashi]);

  const handleAddToCart = async (product: Product, qty = 1, variantId?: string, goCart = false) => {
    const prodAwaiting = Boolean(product.awaitingImage) || !product.images || product.images.length === 0;
    const isGemstone = String(product.productType || '').toUpperCase() === 'GEMSTONE';
    if (isGemstone && prodAwaiting) {
      Alert.alert('Image Pending', 'Real photograph verification for this gemstone is pending.');
      return;
    }
    try {
      setAddingId(product.id);
      await addToCart(product.id, qty, variantId);
      if (goCart) {
        setDetailProduct(null);
        onNavigateCart();
      } else {
        Alert.alert('Added to Cart', `${product.name} (${qty}) added to your cart.`);
      }
    } catch (e: any) {
      Alert.alert('Cart Error', e?.message || 'Unable to add item to cart.');
    } finally {
      setAddingId(null);
    }
  };

  // Compute total cart value cleanly using variant price when present
  const cartSubtotal =
    cart?.subtotal ??
    (cart?.items || []).reduce((sum, item) => {
      const uPrice = Number(
        item.variant?.discountPrice ?? item.variant?.price ?? item.product?.discountPrice ?? item.product?.price ?? 0,
      );
      return sum + uPrice * item.quantity;
    }, 0);

  return (
    <View style={styles.safe}>
      {/* Top Header Bar */}
      <View style={[styles.header, { paddingTop: headerPaddingTop }]}>
        <View style={styles.headerRow}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={24} color={colors.primary} />
            </TouchableOpacity>
          )}
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>{t('store_title')}</Text>
            <Text style={styles.headerSubtitle}>{t('profile_guarantee_sub')}</Text>
          </View>
          <TouchableOpacity style={styles.cartIconBtn} onPress={onNavigateCart} activeOpacity={0.7}>
            <Ionicons name="cart-outline" size={22} color={colors.primary} />
            {itemCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{itemCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="नारळ, फुले, दिवा, तेल, वाती, संपूर्ण पूजा ताट शोधा..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={fetchProducts}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery('');
                fetchProducts();
              }}
            >
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {STORE_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.categoryChip,
                  isSelected && styles.categoryChipSelected,
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextSelected,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Products Grid */}
      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading sacred puja kits...</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.listContent, itemCount > 0 && { paddingBottom: 100 }]}
          ListHeaderComponent={
            rashis.length > 0 ? (
              <View style={{ marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '800', color: '#832812' }}>
                      💎 Shop Gemstones by Your Rashi
                    </Text>
                    <Text style={{ fontSize: 11, color: '#92400E', marginTop: 1 }}>
                      तुमच्या राशीनुसार रत्ने निवडा (Traditional 12 Rashi Mapping)
                    </Text>
                  </View>
                  {selectedRashi && (
                    <TouchableOpacity
                      onPress={() => setSelectedRashi(null)}
                      style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: colors.primary }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>Clear ({selectedRashi})</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 8 }}>
                  {rashis.map((r) => {
                    const isSelected = selectedRashi === r.key;
                    const primaryProd = r.products?.[0] || null;
                    return (
                      <View
                        key={r.key}
                        style={{
                          width: 154,
                          backgroundColor: isSelected ? '#FFFBEB' : '#FFFFFF',
                          borderRadius: 14,
                          padding: 10,
                          borderWidth: isSelected ? 1.5 : 1,
                          borderColor: isSelected ? '#B45309' : '#F1E5D1',
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                          <Text style={{ fontSize: 20 }}>{r.symbol}</Text>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: '#B45309', backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 }}>
                            {r.rulingPlanet}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#0F172A' }}>{r.nameMr}</Text>
                        <Text style={{ fontSize: 10, color: '#64748B', marginBottom: 6 }}>{r.nameEn}</Text>
                        {r.thumbnail ? (
                          <Image source={{ uri: r.thumbnail }} style={{ width: '100%', height: 74, borderRadius: 8, marginBottom: 6 }} resizeMode="cover" />
                        ) : (
                          <View style={{ width: '100%', height: 74, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderStyle: 'dashed', borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                            <Ionicons name="diamond-outline" size={20} color="#94A3B8" />
                            <Text style={{ fontSize: 9, color: '#64748B', marginTop: 2 }}>Image Pending</Text>
                          </View>
                        )}
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#78350F' }} numberOfLines={1}>{r.gemstoneEn}</Text>
                        <Text style={{ fontSize: 10, color: '#92400E', marginBottom: 8 }} numberOfLines={1}>{r.gemstoneMr}</Text>
                        <TouchableOpacity
                          onPress={() => {
                            if (primaryProd) {
                              openProductDetail(primaryProd, `${r.symbol} ${r.nameMr} (${r.nameEn}) — ${r.gemstoneEn}`);
                            } else {
                              setSelectedRashi(r.key);
                              setSelectedCategory('रत्ने (Gemstones)');
                            }
                          }}
                          style={{
                            backgroundColor: primaryProd ? colors.primary : '#F1F5F9',
                            borderRadius: 8,
                            paddingVertical: 6,
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ fontSize: 10, fontWeight: '700', color: primaryProd ? '#FFFFFF' : '#475569' }}>
                            {primaryProd ? 'View Gemstone' : 'Awaiting Stock'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </ScrollView>

                <Text style={{ fontSize: 10, color: '#64748B', marginTop: 8, lineHeight: 14 }}>
                  ⓘ {rashiDisclosure}
                </Text>
              </View>
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchProducts();
              }}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="gift-outline" size={48} color={colors.borderDark} />
              <Text style={styles.emptyTitle}>कोणतेही किट आढळले नाही</Text>
              <Text style={styles.emptySubtitle}>कृपया इतर सामग्री नाव शोधून पहा.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const isAdding = addingId === item.id;
            const isGemstone = String(item.productType || '').toUpperCase() === 'GEMSTONE';
            const hasImage = !item.awaitingImage && item.images && item.images.length > 0;
            const outOfStock = (item.stockQuantity || 0) <= 0 && (!item.variants || item.variants.every((v) => v.stockQuantity <= 0));
            const hasDiscount = item.discountPrice && Number(item.discountPrice) > Number(item.price);
            const savingsPercent = hasDiscount
              ? Math.round(((Number(item.discountPrice) - Number(item.price)) / Number(item.discountPrice)) * 100)
              : 0;

            return (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => openProductDetail(item)}
                style={styles.productCard}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.productImgContainer}>
                    {hasImage ? (
                      <Image source={{ uri: item.images![0] }} style={styles.productImage} resizeMode="cover" />
                    ) : (
                      <View style={{ alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                        <Ionicons name="diamond-outline" size={28} color="#94A3B8" />
                        <Text style={{ fontSize: 9, color: '#64748B', marginTop: 2, textAlign: 'center' }}>Image Pending</Text>
                      </View>
                    )}
                    <View style={styles.pureBadge}>
                      <Text style={styles.pureText}>{isGemstone ? '💎 Verified Ratna' : '🚩 १००% शुद्ध'}</Text>
                    </View>
                  </View>

                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={2}>
                      {item.name}
                    </Text>

                    {item.planetAssociation && (
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#B45309', marginBottom: 4 }}>
                        Planet: {item.planetAssociation} {item.variants && item.variants.length > 0 ? `• ${item.variants.length} Weights` : ''}
                      </Text>
                    )}

                    <Text style={styles.productDesc} numberOfLines={2}>
                      {item.description}
                    </Text>

                    {/* Price and Action Buttons */}
                    <View style={styles.cardFooter}>
                      <View>
                        <View style={styles.priceRow}>
                          <Text style={styles.productPrice}>₹{Number(item.price).toLocaleString('en-IN')}</Text>
                          {hasDiscount && (
                            <Text style={styles.originalPrice}>₹{Number(item.discountPrice).toLocaleString('en-IN')}</Text>
                          )}
                        </View>
                        <Text style={{ fontSize: 10, color: outOfStock ? colors.error : '#15803D', fontWeight: '600' }}>
                          {outOfStock ? 'Out of Stock' : `In Stock (${item.stockQuantity})`}
                        </Text>
                        {savingsPercent > 0 && (
                          <Text style={styles.savingTag}>{savingsPercent}% OFF</Text>
                        )}
                      </View>

                      <TouchableOpacity
                        style={[styles.addBtn, (outOfStock || (isGemstone && !hasImage)) && { opacity: 0.45 }]}
                        onPress={() => isGemstone ? openProductDetail(item) : handleAddToCart(item, 1, item.variants?.[0]?.id)}
                        disabled={isAdding || outOfStock}
                        activeOpacity={0.8}
                      >
                        {isAdding ? (
                          <ActivityIndicator size="small" color={colors.textWhite} />
                        ) : (
                          <>
                            <Ionicons name={isGemstone ? 'eye-outline' : 'bag-add'} size={15} color={colors.textWhite} />
                            <Text style={styles.addBtnText}>{isGemstone ? 'Select Weight' : 'Add to Cart'}</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Floating Bottom Cart Bar */}
      {itemCount > 0 && (
        <View style={styles.floatingCartBar}>
          <View>
            <Text style={styles.floatingCartCount}>
              {itemCount} {itemCount === 1 ? 'पूजा किट' : 'पूजा किट्स'} पवित्र कार्टमध्ये
            </Text>
            <Text style={styles.floatingCartTotal}>एकूण: ₹{cartSubtotal}</Text>
          </View>
          <TouchableOpacity style={styles.checkoutBtn} onPress={onNavigateCart} activeOpacity={0.85}>
            <Text style={styles.checkoutBtnText}>कार्ट पहा व ऑर्डर करा</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.textWhite} />
          </TouchableOpacity>
        </View>
      )}

      {/* Product & Gemstone Details Modal */}
      <Modal
        visible={Boolean(detailProduct)}
        animationType="slide"
        onRequestClose={() => setDetailProduct(null)}
      >
        {detailProduct && (() => {
          const imgs = (!detailProduct.awaitingImage && detailProduct.images) ? detailProduct.images : [];
          const activeImg = imgs[detailImgIdx] || imgs[0] || null;
          const variants = (detailProduct.variants || []).filter((v) => v.isActive !== false);
          const unitPrice = Number(
            detailVariant?.discountPrice ?? detailVariant?.price ?? detailProduct.discountPrice ?? detailProduct.price ?? 0,
          );
          const comparePrice = detailVariant
            ? Number(detailVariant.price)
            : Number(detailProduct.price);
          const mrpHigher = comparePrice > unitPrice;
          const availStock = detailVariant ? detailVariant.stockQuantity : detailProduct.stockQuantity;
          const meta: any = detailProduct.metadata || {};
          const isGem = String(detailProduct.productType || '').toUpperCase() === 'GEMSTONE';
          const canBuy = availStock > 0 && (!isGem || Boolean(activeImg));

          return (
            <View style={{ flex: 1, backgroundColor: '#FFFDF9', paddingTop: headerPaddingTop }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#F1E5D1' }}>
                <TouchableOpacity onPress={() => setDetailProduct(null)} style={{ padding: 6 }}>
                  <Ionicons name="close" size={24} color={colors.primary} />
                </TouchableOpacity>
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#832812', flex: 1, marginLeft: 8 }} numberOfLines={1}>
                  {meta.nameMr ? `${meta.nameMr} • ${meta.nameEn || detailProduct.name}` : detailProduct.name}
                </Text>
                <TouchableOpacity onPress={() => { setDetailProduct(null); onNavigateCart(); }} style={{ padding: 6 }}>
                  <Ionicons name="cart-outline" size={22} color={colors.primary} />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
                {detailRashiNote && (
                  <View style={{ backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', borderRadius: 10, padding: 10, marginBottom: 10 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#78350F' }}>{detailRashiNote}</Text>
                  </View>
                )}

                {/* Main Image + Thumbnail Gallery + Zoom Toggle */}
                {activeImg ? (
                  <View>
                    <TouchableOpacity onPress={() => setImageZoomed(!imageZoomed)} activeOpacity={0.9}>
                      <Image
                        source={{ uri: activeImg }}
                        style={{ width: '100%', height: imageZoomed ? 360 : 240, borderRadius: 14, backgroundColor: '#FFFFFF' }}
                        resizeMode={imageZoomed ? 'contain' : 'cover'}
                      />
                      <View style={{ position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                        <Text style={{ fontSize: 10, color: '#FFFFFF', fontWeight: '600' }}>
                          {imageZoomed ? 'Tap to shrink' : 'Tap to zoom'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    {imgs.length > 1 && (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} contentContainerStyle={{ gap: 8 }}>
                        {imgs.map((uri, idx) => (
                          <TouchableOpacity key={`${uri}-${idx}`} onPress={() => setDetailImgIdx(idx)}>
                            <Image
                              source={{ uri }}
                              style={{ width: 56, height: 56, borderRadius: 8, borderWidth: 2, borderColor: idx === detailImgIdx ? colors.primary : '#E2E8F0' }}
                            />
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                ) : (
                  <View style={{ height: 200, borderRadius: 14, backgroundColor: '#F8FAFC', borderWidth: 1, borderStyle: 'dashed', borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="diamond-outline" size={38} color="#94A3B8" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginTop: 6 }}>Image Pending</Text>
                    <Text style={{ fontSize: 10, color: '#64748B', marginTop: 2 }}>Admin verification &amp; photograph upload required before sale.</Text>
                  </View>
                )}

                {/* Title & Pricing */}
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A', marginTop: 14 }}>{detailProduct.name}</Text>
                {meta.nameMr && <Text style={{ fontSize: 13, fontWeight: '700', color: '#832812', marginTop: 2 }}>{meta.nameMr}</Text>}
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: colors.primary }}>₹{unitPrice.toLocaleString('en-IN')}</Text>
                  {mrpHigher && (
                    <Text style={{ fontSize: 14, color: '#94A3B8', textDecorationLine: 'line-through' }}>
                      ₹{comparePrice.toLocaleString('en-IN')}
                    </Text>
                  )}
                  <Text style={{ fontSize: 12, fontWeight: '700', color: availStock > 0 ? '#15803D' : colors.error, marginLeft: 'auto' }}>
                    {availStock > 0 ? `In Stock (${availStock})` : 'Out of Stock'}
                  </Text>
                </View>

                {/* Weight Variant Selector */}
                {variants.length > 0 && (
                  <View style={{ marginTop: 14 }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#1E293B', marginBottom: 6 }}>Select Weight / Carat Variant:</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {variants.map((v) => {
                        const active = detailVariant?.id === v.id;
                        return (
                          <TouchableOpacity
                            key={v.id}
                            onPress={() => { setDetailVariant(v); setDetailQty(1); }}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 8,
                              borderRadius: 10,
                              borderWidth: 1.5,
                              borderColor: active ? colors.primary : '#E2E8F0',
                              backgroundColor: active ? '#FEF2F2' : '#FFFFFF',
                            }}
                          >
                            <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.primary : '#0F172A' }}>{v.name}</Text>
                            <Text style={{ fontSize: 10, color: '#64748B' }}>
                              ₹{Number(v.discountPrice ?? v.price).toLocaleString('en-IN')} • {v.stockQuantity > 0 ? `${v.stockQuantity} left` : 'Out'}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Quantity Selector */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#1E293B' }}>Quantity</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <TouchableOpacity onPress={() => setDetailQty((q) => Math.max(1, q - 1))} style={{ padding: 6, backgroundColor: '#F1F5F9', borderRadius: 8 }}>
                      <Ionicons name="remove" size={16} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>{detailQty}</Text>
                    <TouchableOpacity onPress={() => setDetailQty((q) => Math.min(Math.max(1, availStock), q + 1))} style={{ padding: 6, backgroundColor: '#F1F5F9', borderRadius: 8 }}>
                      <Ionicons name="add" size={16} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Verified Gemstone Specifications */}
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0F172A', marginTop: 16, marginBottom: 6 }}>
                  Verified Product Specifications &amp; Certification
                </Text>
                <View style={{ backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#E2E8F0', gap: 6 }}>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Ruling Planet: {meta.rulingPlanet || detailProduct.planetAssociation || 'Pending Verification'}</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Rashi Association: {Array.isArray(meta.rashiAssociations) ? meta.rashiAssociations.join(', ') : 'Pending Verification'}</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Origin: {meta.origin || 'Pending Verification'}</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Classification: {meta.naturalOrSynthetic || 'Pending Verification'}</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Treatment Disclosure: {meta.treatmentDisclosure || 'Pending Verification'}</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Cut &amp; Shape / Clarity: {meta.cutShape || 'N/A'} • {meta.clarity || 'N/A'}</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Certificate: {meta.certificateIssuer ? `${meta.certificateIssuer} (#${meta.certificateNumber || '—'})` : (meta.certificationDetails || 'Pending Verification')}</Text>
                  <Text style={{ fontSize: 12, color: '#334155' }}>• Delivery &amp; Return: {detailProduct.deliveryEstimate || 'Insured courier delivery'} • {meta.returnPolicy || 'Verified return policy'}</Text>
                </View>

                <Text style={{ fontSize: 12, color: '#475569', marginTop: 12, lineHeight: 18 }}>
                  {detailProduct.description}
                </Text>

                {/* Required Traditional Disclosure */}
                <View style={{ marginTop: 14, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#E2E8F0' }}>
                  <Text style={{ fontSize: 11, color: '#475569', lineHeight: 16 }}>
                    ⓘ {rashiDisclosure}
                  </Text>
                </View>
              </ScrollView>

              {/* Sticky Add to Cart + Buy Now */}
              <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: 10, padding: 14, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                <TouchableOpacity
                  disabled={!canBuy || addingId === detailProduct.id}
                  onPress={() => handleAddToCart(detailProduct, detailQty, detailVariant?.id, false)}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', opacity: canBuy ? 1 : 0.45 }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '800', color: colors.primary }}>Add to Cart</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={!canBuy || addingId === detailProduct.id}
                  onPress={() => handleAddToCart(detailProduct, detailQty, detailVariant?.id, true)}
                  style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', opacity: canBuy ? 1 : 0.45 }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>Buy Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFF8EC',
  },
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: '#F1E5D1',
    paddingBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backBtn: {
    padding: 6,
    marginRight: 6,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#832812',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#D97706',
    fontWeight: '600',
  },
  cartIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: colors.error,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.textWhite,
    fontSize: 10,
    fontWeight: '800',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: '#1E293B',
  },
  categoryScroll: {
    paddingHorizontal: 16,
    paddingBottom: 4,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  categoryChipSelected: {
    backgroundColor: '#832812',
    borderColor: '#832812',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  categoryChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
  },
  listContent: {
    padding: 16,
    gap: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1E5D1',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    gap: 14,
  },
  productImgContainer: {
    width: 100,
    height: 120,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  pureBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(131, 40, 18, 0.9)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  pureText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  productInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
    lineHeight: 20,
  },
  ingredientsPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginVertical: 4,
  },
  ingredientsPill: {
    fontSize: 10,
    fontWeight: '700',
    color: '#92400E',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  productDesc: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  productPrice: {
    fontSize: 17,
    fontWeight: '900',
    color: '#832812',
  },
  originalPrice: {
    fontSize: 12,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  savingTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#166534',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#832812',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  floatingCartBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 8,
  },
  floatingCartCount: {
    fontSize: 12,
    color: '#CBD5E1',
    fontWeight: '600',
  },
  floatingCartTotal: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FEF3C7',
    marginTop: 2,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F59E0B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  checkoutBtnText: {
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '800',
  },
});
