/**
 * DevSutra Cultural Assets and Static Reference Data
 * Matches the Speedy Pandit authentic Indian design and functionality
 */

export const APP_IMAGES = {
  // Banners - Authentic Indian Vedic Ritual Imagery
  heroBanner: require('../../assets/images/banners/family-puja-banner.jpg'),
  mainHero: require('../../assets/images/banners/main-hero.jpg'),
  familyBanner: require('../../assets/images/banners/family-puja-banner.jpg'),

  // Icons
  devsutraMudra: require('../../assets/images/icons/devsutra-mudra.jpg'),
  panditAvatar: require('../../assets/images/icons/pandit-avatar.jpg'),

  // Authentic Puja Ceremonies
  vaastuShanti: require('../../assets/images/pujas/vaastu-shanti.jpg'),
  grihaPravesh: require('../../assets/images/pujas/griha-pravesh.jpg'),
  ganpatiHawan: require('../../assets/images/pujas/ganpati-hawan.jpg'),
  dhanvantariHawan: require('../../assets/images/pujas/dhanvantari-hawan.jpg'),
  lakshmiPuja: require('../../assets/images/pujas/lakshmi-puja.jpg'),
  vastuSthapana: require('../../assets/images/pujas/vastu-sthapana.jpg'),
  satyanarayan: require('../../assets/images/pujas/satyanarayan.jpg'),
  mahamrityunjaya: require('../../assets/images/pujas/mahamrityunjaya.jpg'),
  rudrabhishek: require('../../assets/images/pujas/rudrabhishek.jpg'),
  navgrahShanti: require('../../assets/images/pujas/navgrah-shanti.jpg'),
  marriagePuja: require('../../assets/images/pujas/marriage-puja.jpg'),
  shivaParivar: require('../../assets/images/pujas/shiva-parivar.jpg'),
  akshayaTritiya: require('../../assets/images/pujas/akshaya-tritiya.jpg'),
  ambabaiPuja: require('../../assets/images/pujas/ambabai-puja.jpg'),
  dailyDevpuja: require('../../assets/images/pujas/daily-devpuja.jpg'),
  tulsiPuja: require('../../assets/images/pujas/tulsi-puja.jpg'),
  hanumanPuja: require('../../assets/images/pujas/hanuman-puja.jpg'),

  // 12 Rashi Gemstones (Navaratna Studio Images)
  gemRedCoral: require('../../assets/images/gemstones/red-coral-moonga.png'),
  gemDiamond: require('../../assets/images/gemstones/diamond-heera.png'),
  gemEmerald: require('../../assets/images/gemstones/emerald-panna.jpg'),
  gemPearl: require('../../assets/images/gemstones/pearl-moti.jpg'),
  gemRuby: require('../../assets/images/gemstones/ruby-manik.jpg'),
  gemYellowSapphire: require('../../assets/images/gemstones/yellow-sapphire-pukhraj.png'),
  gemBlueSapphire: require('../../assets/images/gemstones/blue-sapphire-neelam.png'),

  // Pandits
  panditRameshwar: require('../../assets/images/pandits/pandit-rameshwar.jpg'),
  panditVidyadhar: require('../../assets/images/pandits/pandit-vidyadhar.jpg'),
  panditAnant: require('../../assets/images/pandits/pandit-anant.jpg'),
  panditGirish: require('../../assets/images/pandits/pandit-girish.jpg'),
  panditAcharya: require('../../assets/images/pandits/pandit-acharya.jpg'),

  // Temples
  templeVaranasi: require('../../assets/images/temples/temple-varanasi.jpg'),
  templeDiya: require('../../assets/images/temples/temple-diya-decor.jpg'),
  templeInterior: require('../../assets/images/temples/temple-interior.jpg'),
  vedicPanchang: require('../../assets/images/vedic/panchanga.jpg'),
  vedicRashis: require('../../assets/images/vedic/twelve-rashis.jpg'),

  // Puja Samagri
  brassThali: require('../../assets/images/puja-samagri/brass-puja-thali.jpg'),
  brassKalash: require('../../assets/images/puja-samagri/brass-kalash.jpg'),
  pureGhee: require('../../assets/images/puja-samagri/pure-cow-ghee.jpg'),
  havanKit: require('../../assets/images/puja-samagri/havan-samagri-kit.jpg'),
  camphorIncense: require('../../assets/images/puja-samagri/camphor-incense.jpg'),
  rudrakshaMala: require('../../assets/images/puja-samagri/rudraksha-mala.jpg'),
  kumkumHaldi: require('../../assets/images/puja-samagri/kumkum-haldi.jpg'),
};

export function resolveRashiGemstoneImage(rashiOrGem?: string | null) {
  const k = String(rashiOrGem || '').toLowerCase();
  if (k.includes('mesha') || k.includes('mesh') || k.includes('aries') || k.includes('vrishchik') || k.includes('scorpio') || k.includes('coral') || k.includes('moonga') || k.includes('praval')) {
    return APP_IMAGES.gemRedCoral;
  }
  if (k.includes('vrishabh') || k.includes('taurus') || k.includes('tula') || k.includes('libra') || k.includes('diamond') || k.includes('heera')) {
    return APP_IMAGES.gemDiamond;
  }
  if (k.includes('mithun') || k.includes('gemini') || k.includes('kanya') || k.includes('virgo') || k.includes('emerald') || k.includes('panna')) {
    return APP_IMAGES.gemEmerald;
  }
  if (k.includes('karka') || k.includes('cancer') || k.includes('pearl') || k.includes('moti')) {
    return APP_IMAGES.gemPearl;
  }
  if (k.includes('simha') || k.includes('leo') || k.includes('ruby') || k.includes('manik')) {
    return APP_IMAGES.gemRuby;
  }
  if (k.includes('dhanu') || k.includes('sagittarius') || k.includes('meen') || k.includes('pisces') || k.includes('yellow') || k.includes('pukhraj')) {
    return APP_IMAGES.gemYellowSapphire;
  }
  if (k.includes('makar') || k.includes('capricorn') || k.includes('kumbha') || k.includes('aquarius') || k.includes('blue') || k.includes('neelam')) {
    return APP_IMAGES.gemBlueSapphire;
  }
  return APP_IMAGES.gemYellowSapphire;
}

export interface CatalogPujaItem {
  id: string;
  name: string;
  devanagariName: string;
  category: string;
  discount: string;
  price: number;
  originalPrice: number;
  image: any;
  duration: string;
  samagriIncluded: boolean;
  description: string;
}

export const SPEEDY_PUJA_CATALOG: CatalogPujaItem[] = [
  {
    id: 'griha-pravesh',
    name: 'Griha Pravesh Puja',
    devanagariName: 'गृह प्रवेश पूजा',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 5100,
    originalPrice: 5100,
    image: APP_IMAGES.grihaPravesh,
    duration: '180 min',
    samagriIncluded: true,
    description: 'Vastu Shanti, Navgraha Havan, Dwar Puja, Milk boiling ritual, and auspicious first entry into new home for prosperity and positive energy.',
  },
  {
    id: 'satyanarayan',
    name: 'Satyanarayan Katha',
    devanagariName: 'सत्यनारायण महापूजा',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 2500,
    originalPrice: 2500,
    image: APP_IMAGES.satyanarayan,
    duration: '120 min',
    samagriIncluded: true,
    description: 'Complete 5-chapter Sri Satyanarayan Katha with Panchamrit abhishek, banana leaf mandap, and Sheera Mahaprasad.',
  },
  {
    id: 'vaastu-shanti',
    name: 'Vastu Shanti Puja',
    devanagariName: 'वास्तु शांति पूजा',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 7100,
    originalPrice: 7100,
    image: APP_IMAGES.vaastuShanti,
    duration: '210 min',
    samagriIncluded: true,
    description: 'Purifies home directions, eliminates Vastu doshas, and brings prosperity with authentic Navagraha sthapana.',
  },
  {
    id: 'ganesh-puja',
    name: 'Ganesh Puja',
    devanagariName: 'गणेश पूजन व हवन',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 1500,
    originalPrice: 1500,
    image: APP_IMAGES.ganpatiHawan,
    duration: '90 min',
    samagriIncluded: true,
    description: 'Vighnaharta Lord Ganesha fire oblation invoking auspicious beginnings, obstacle removal, and divine wisdom.',
  },
  {
    id: 'rudrabhishek',
    name: 'Rudrabhishek',
    devanagariName: 'रुद्राभिषेक पूजन',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 3100,
    originalPrice: 3100,
    image: APP_IMAGES.rudrabhishek,
    duration: '120 min',
    samagriIncluded: true,
    description: 'Sacred Shiva Abhishek with Panchamrit, Belpatra, and authentic Vedic Namakam-Chamakam chantings at home altar.',
  },
  {
    id: 'navgraha-shanti',
    name: 'Navgraha Shanti',
    devanagariName: 'नवग्रह शांती',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 5100,
    originalPrice: 5100,
    image: APP_IMAGES.vastuSthapana,
    duration: '150 min',
    samagriIncluded: true,
    description: 'Harmonization of the nine celestial planetary deities with authentic Samidha havan to mitigate planetary malefic periods.',
  },
  {
    id: 'lakshmi-puja',
    name: 'Lakshmi Puja',
    devanagariName: 'महालक्ष्मी पूजन',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 2500,
    originalPrice: 2500,
    image: APP_IMAGES.lakshmiPuja,
    duration: '90 min',
    samagriIncluded: true,
    description: 'Invokes Goddess Mahalakshmi with authentic Ashta Lakshmi Stotram, Kanakadhara Vidhi, and lotus offerings.',
  },
  {
    id: 'maha-lakshmi-puja',
    name: 'Maha Lakshmi Puja',
    devanagariName: 'महालक्ष्मी महापूजा',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 5100,
    originalPrice: 5100,
    image: APP_IMAGES.lakshmiPuja,
    duration: '150 min',
    samagriIncluded: true,
    description: 'Elaborate royal Lakshmi ritual with 1008 Sri Sukta Samputit havan, Kanakadhara Stotra, and Mahabhog offering for supreme prosperity.',
  },
  {
    id: 'kaal-sarp',
    name: 'Kaal Sarp Dosh Puja',
    devanagariName: 'कालसर्प दोष पूजा',
    category: 'Dosha Nivaran',
    discount: 'वेदिक प्रमाणित',
    price: 7100,
    originalPrice: 7100,
    image: APP_IMAGES.rudrabhishek,
    duration: '240 min',
    samagriIncluded: true,
    description: 'Specialized Vedic rite with silver Naag-Nagin pair offering, Rahu-Ketu Japa, and Rudra Abhishek to mitigate sudden reversals.',
  },
  {
    id: 'mahamrityunjaya',
    name: 'Maha Mrityunjaya Jaap',
    devanagariName: 'महामृत्युंजय जाप',
    category: 'Dosha Nivaran',
    discount: 'वेदिक प्रमाणित',
    price: 11000,
    originalPrice: 11000,
    image: APP_IMAGES.mahamrityunjaya,
    duration: '240 min',
    samagriIncluded: true,
    description: 'Potent Vedic fire yajna chanting 1008 Mahamrityunjaya Mantras for health, vitality, and overcoming adversity.',
  },
  {
    id: 'navgrah-shanti',
    name: 'Navgrah Shanti Hawan',
    devanagariName: 'नवग्रह शांति हवन',
    category: 'Home Pooja',
    discount: 'वेदिक प्रमाणित',
    price: 5100,
    originalPrice: 5100,
    image: APP_IMAGES.navgrahShanti,
    duration: '150 min',
    samagriIncluded: true,
    description: 'Pacification of planetary doshas through nine specific samidha woods, grains, and Vedic graha suktas.',
  },
];

export interface FeedPost {
  id: string;
  title: string;
  category: string;
  duration: string;
  date: string;
  likes: number;
  views: number;
  videoUrl?: string;
  thumbnail: any;
}

export const FEED_POSTS: FeedPost[] = [
  {
    id: 'post-1',
    title: 'कुंडलिनी जागरण व ध्यान साधना: मनाची एकाग्रता आणि आत्मिक शांतीचा मार्ग',
    category: 'वैदिक ध्यान',
    duration: '18:45',
    date: '2026-11-15',
    likes: 342,
    views: 1250,
    thumbnail: APP_IMAGES.templeDiya,
  },
  {
    id: 'post-2',
    title: 'सत्यनारायण पूजेचे महत्त्व आणि शास्त्रोक्त विधी: घरात सुख-समृद्धीचा वास कसा करावा?',
    category: 'पूजा विधी',
    duration: '14:20',
    date: '2026-11-10',
    likes: 520,
    views: 2180,
    thumbnail: APP_IMAGES.satyanarayan,
  },
  {
    id: 'post-3',
    title: 'रुद्राभिषेक आणि महामृत्युंजय मंत्र: भगवान शंकराच्या पूजेने मिळणारे आरोग्य व शांती',
    category: 'शिव उपासना',
    duration: '22:10',
    date: '2026-11-04',
    likes: 890,
    views: 3420,
    thumbnail: APP_IMAGES.rudrabhishek,
  },
  {
    id: 'post-4',
    title: 'वास्तुशास्त्र आणि गृहप्रवेश: नवीन घरात सुख, आरोग्य व ऐश्वर्यासाठी आवश्यक वास्तु नियम',
    category: 'वास्तुशास्त्र',
    duration: '16:30',
    date: '2026-10-28',
    likes: 674,
    views: 1980,
    thumbnail: APP_IMAGES.vaastuShanti,
  },
  {
    id: 'post-5',
    title: 'नवग्रह शांती आणि शुभ मुहूर्त: ग्रहांच्या अनुकूलतेसाठी सोपे व परिणामकारक उपाय',
    category: 'ज्योतिष शास्त्र',
    duration: '12:15',
    date: '2026-10-20',
    likes: 415,
    views: 1540,
    thumbnail: APP_IMAGES.navgrahShanti,
  },
];

export interface NotificationItem {
  id: string;
  title: string;
  date: string;
}

export const NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'श्री सत्यनारायण पूजेचे बुकिंग यशस्वीरीत्या स्वीकारले गेले आहे. अधिकृत पुरोहित आपल्याशी लवकरच संपर्क करतील.',
    date: '18 Nov 2026',
  },
  {
    id: 'notif-2',
    title: 'आगामी कार्तिक एकादशी व तुलसी विवाह मुहूर्तासाठी पंडितजींचे पूर्व-बुकिंग सुरू झाले आहे.',
    date: '17 Nov 2026',
  },
  {
    id: 'notif-3',
    title: 'नवीन वास्तु शांति व गृहप्रवेश विधी पॅकेज उपलब्ध — १००% शुद्ध हवन साहित्य आणि होम डिलिव्हरीसह.',
    date: '15 Nov 2026',
  },
  {
    id: 'notif-4',
    title: 'आपल्या खात्यात ३०० स्पीड मुद्रा (₹३०० डिस्काउंट) जमा झाले आहेत.',
    date: '14 Nov 2026',
  },
];

export interface PanchangMuhuratItem {
  id: string;
  name: string;
  devanagariName: string;
  dateStr: string;
  badge: string;
  badgeType: 'recommended' | 'today' | 'tomorrow' | 'date';
  icon: 'kalash' | 'diya' | 'calendar' | 'om' | 'lotus' | 'ganesh';
  description: string;
  pujaId: string;
}

export const NEXT_30_DAYS_PANCHANG: PanchangMuhuratItem[] = [
  {
    id: 'panchang-1',
    name: 'Satyanarayana Puja',
    devanagariName: 'सत्यनारायण महापूजा',
    dateStr: 'शुभ मुहूर्त',
    badge: '★ Recommended',
    badgeType: 'recommended',
    icon: 'kalash',
    description: 'Popular family pooja for prosperity, peace & family harmony.',
    pujaId: 'satyanarayan',
  },
  {
    id: 'panchang-2',
    name: 'Shukla Ashtami',
    devanagariName: 'शुक्ल अष्टमी (दुर्गाष्टमी)',
    dateStr: '18 Nov',
    badge: 'Today • 18 Nov',
    badgeType: 'today',
    icon: 'diya',
    description: 'Ashtami — monthly auspicious day; often dedicated to Maa Durga & Shiva.',
    pujaId: 'rudrabhishek',
  },
  {
    id: 'panchang-3',
    name: 'Shukla Navami',
    devanagariName: 'अक्षय आवळा नवमी',
    dateStr: '19 Nov',
    badge: 'Tomorrow • 19 Nov',
    badgeType: 'tomorrow',
    icon: 'calendar',
    description: 'Navami — sacred ninth lunar day; many honor Lord Vishnu and nature.',
    pujaId: 'satyanarayan',
  },
  {
    id: 'panchang-4',
    name: 'Karthika Ekadashi',
    devanagariName: 'कार्तिक प्रबोधिनी एकादशी',
    dateStr: '20 Nov',
    badge: '20 Nov',
    badgeType: 'date',
    icon: 'calendar',
    description: 'Prabodhini Ekadashi — awakening of Lord Vishnu, ending of Chaturmas.',
    pujaId: 'lakshmi-puja',
  },
  {
    id: 'panchang-5',
    name: 'Shukla Ekadashi / Tulsi Vivah',
    devanagariName: 'तुलसी विवाह प्रारंभ',
    dateStr: '21 Nov',
    badge: '21 Nov',
    badgeType: 'date',
    icon: 'calendar',
    description: 'Ekadashi / Dwadashi — auspicious wedding of Tulsi Mata & Shaligram.',
    pujaId: 'satyanarayan',
  },
  {
    id: 'panchang-6',
    name: 'Karthika Pradosham',
    devanagariName: 'कार्तिक सोम/शनि प्रदोष',
    dateStr: '22 Nov',
    badge: '22 Nov',
    badgeType: 'date',
    icon: 'calendar',
    description: 'Pradosh Vrat — dusk worship of Lord Shiva for peace and liberation.',
    pujaId: 'rudrabhishek',
  },
  {
    id: 'panchang-7',
    name: 'Vaikuntha Chaturdashi',
    devanagariName: 'वैकुंठ चतुर्दशी (हरि-हर)',
    dateStr: '23 Nov',
    badge: '23 Nov',
    badgeType: 'date',
    icon: 'diya',
    description: 'Sacred midnight worship uniting Lord Shiva and Lord Vishnu.',
    pujaId: 'rudrabhishek',
  },
  {
    id: 'panchang-8',
    name: 'Tripurari Purnima',
    devanagariName: 'त्रिपुरारी पौर्णिमा (देव दिवाळी)',
    dateStr: '24 Nov',
    badge: '24 Nov',
    badgeType: 'date',
    icon: 'diya',
    description: 'Dev Diwali — lighting 365 wicks & sacred deepotsav at temples.',
    pujaId: 'satyanarayan',
  },
  {
    id: 'panchang-9',
    name: 'Margashirsha Guruvar',
    devanagariName: 'मार्गशीर्ष महालक्ष्मी गुरुवार',
    dateStr: '26 Nov',
    badge: '26 Nov',
    badgeType: 'date',
    icon: 'lotus',
    description: 'Mahalakshmi Vrat first Thursday for boundless wealth & harmony.',
    pujaId: 'lakshmi-puja',
  },
  {
    id: 'panchang-10',
    name: 'Sankashti Chaturthi',
    devanagariName: 'संकष्ट हर चतुर्थी व्रत',
    dateStr: '28 Nov',
    badge: '28 Nov',
    badgeType: 'date',
    icon: 'ganesh',
    description: 'Monthly sacred Ganesh fast with evening moonrise arghya.',
    pujaId: 'ganpati-hawan',
  },
  {
    id: 'panchang-11',
    name: 'Kalbhairav Jayanti',
    devanagariName: 'कालभैरव अष्टमी जयंती',
    dateStr: '02 Dec',
    badge: '02 Dec',
    badgeType: 'date',
    icon: 'calendar',
    description: 'Fierce avatar of Lord Shiva for complete protection from obstacles.',
    pujaId: 'rudrabhishek',
  },
  {
    id: 'panchang-12',
    name: 'Utpanna Ekadashi',
    devanagariName: 'उत्पन्ना एकादशी व्रत',
    dateStr: '05 Dec',
    badge: '05 Dec',
    badgeType: 'date',
    icon: 'calendar',
    description: 'Birth of Goddess Ekadashi; divine protection of Lord Vishnu.',
    pujaId: 'satyanarayan',
  },
  {
    id: 'panchang-13',
    name: 'Mokshada Ekadashi / Gita Jayanti',
    devanagariName: 'मोक्षदा एकादशी • गीता जयंती',
    dateStr: '19 Dec',
    badge: '19 Dec',
    badgeType: 'date',
    icon: 'calendar',
    description: 'Anniversary of Srimad Bhagavad Gita sermon by Lord Krishna.',
    pujaId: 'satyanarayan',
  },
];

export interface PopularServiceItem {
  id: string;
  name: string;
  devanagariName: string;
  iconName: string;
  category: string;
}

export const POPULAR_SERVICES: PopularServiceItem[] = [
  { id: 'griha-pravesh', name: 'Griha Pravesh', devanagariName: 'गृहप्रवेश पूजन (₹५,१००)', iconName: 'home-outline', category: 'Home Pooja' },
  { id: 'satyanarayan', name: 'Satyanarayan', devanagariName: 'सत्यनारायण कथा (₹२,५००)', iconName: 'flame-outline', category: 'Home Pooja' },
  { id: 'marriage-puja', name: 'Vedic Vivah', devanagariName: 'विवाह संस्कार (₹११,०००)', iconName: 'heart-outline', category: 'Vivah & Sanskar' },
  { id: 'kaal-sarp', name: 'Kaal Sarp Dosh', devanagariName: 'कालसर्प दोष (₹७,१००)', iconName: 'shield-outline', category: 'Dosha Nivaran' },
  { id: 'rudrabhishek', name: 'Rudrabhishek', devanagariName: 'रुद्राभिषेक (₹३,१००)', iconName: 'water-outline', category: 'Home Pooja' },
  { id: 'navchandi', name: 'Navchandi Yagya', devanagariName: 'नवचंडी यज्ञ (₹११,०००)', iconName: 'bonfire-outline', category: 'Havan & Special Pooja' },
  { id: 'ganpati-puja', name: 'Ganesh Puja', devanagariName: 'गणेश पूजन (₹१,५००)', iconName: 'sparkles-outline', category: 'Home Pooja' },
  { id: 'lakshmi-puja', name: 'Lakshmi Pooja', devanagariName: 'महालक्ष्मी पूजन (₹२,५००)', iconName: 'flower-outline', category: 'Festival & Daily Pooja' },
];

export const PILGRIMAGE_CITIES = [
  'Pune', 'Mumbai', 'Nashik', 'Varanasi', 'Ujjain', 'Mathura',
  'Ayodhya', 'Haridwar', 'Puri', 'Rameswaram', 'Gangotri', 'Deoghar', 'Bengaluru'
];

