export interface CatalogueCategoryDef {
  name: string;
  nameMr: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface CataloguePujaDef {
  title: string;
  titleMr: string;
  slug: string;
  categorySlug: string;
  description: string;
  durationMinutes: number;
  basePrice: number;
  samagriPrice: number;
  appropriateTithi?: string;
  suitableWeekday?: string;
  traditionScope?: string;
  requiresGurujiVerification?: boolean;
}

export const MAHARASHTRA_PUJA_CATEGORIES: CatalogueCategoryDef[] = [
  {
    name: 'Nitya / Household Pujas',
    nameMr: 'नित्य व घरगुती पूजा',
    slug: 'nitya-household-pujas',
    description: 'Daily and traditional household Vedic worship rituals practiced in Maharashtra.',
    sortOrder: 1,
  },
  {
    name: 'Deity Pujas',
    nameMr: 'देवता विशेष पूजा',
    slug: 'deity-pujas',
    description: 'Dedicated Upachar, Abhishek, Jaap, and Path rituals for Ishta Devatas.',
    sortOrder: 2,
  },
  {
    name: 'Festivals / Vratas',
    nameMr: 'सण व व्रत पूजा',
    slug: 'festivals-vratas',
    description: 'Traditional Maharashtra Hindu festival, Ekadashi, and Vrat pujas.',
    sortOrder: 3,
  },
  {
    name: 'Shanti / Havan / Special Pujas',
    nameMr: 'शांती, हवन व विशेष विधी',
    slug: 'shanti-havan-special',
    description: 'Vedic Shanti, Dosha Nivaran, Vastu, Pitru, and Homam rituals.',
    sortOrder: 4,
  },
  {
    name: 'Samskaras / Family Rituals',
    nameMr: 'षोडश संस्कार व कौटुंबिक विधी',
    slug: 'samskaras-family-rituals',
    description: 'Traditional Shodasha Samskaras and ancestral Shraddha-Tarpan rites.',
    sortOrder: 5,
  },
  {
    name: 'Other Family / Business Pujas',
    nameMr: 'व्यावसायिक व कौटुंबिक शांती पूजा',
    slug: 'other-family-business-pujas',
    description: 'Vehicle, Shop, Office opening pujas and milestone Ayushya Shanti rituals.',
    sortOrder: 6,
  },
];

const cA = 'nitya-household-pujas';
const cB = 'deity-pujas';
const cC = 'festivals-vratas';
const cD = 'shanti-havan-special';
const cE = 'samskaras-family-rituals';
const cF = 'other-family-business-pujas';

export const MAHARASHTRA_102_PUJAS: CataloguePujaDef[] = [
  // A. Nitya / Household Pujas (1–12)
  { title: 'Daily Devpuja', titleMr: 'नित्य देवपूजा', slug: 'daily-devpuja', categorySlug: cA, description: 'Traditional morning Nitya Devpuja of household deities with Panchamrit snan, Gandha, Akshata, Pushpa, Dhoop, Deep, and Naivedya.', durationMinutes: 30, basePrice: 501, samagriPrice: 251, appropriateTithi: 'Daily (Nitya)', suitableWeekday: 'All Days' },
  { title: 'Panchopachar Puja', titleMr: 'पंचोपचार पूजा', slug: 'panchopachar-puja', categorySlug: cA, description: 'Five-fold worship offering Gandha, Pushpa, Dhoop, Deep, and Naivedya.', durationMinutes: 30, basePrice: 501, samagriPrice: 251, appropriateTithi: 'Daily (Nitya)', suitableWeekday: 'All Days' },
  { title: 'Shodashopachar Puja', titleMr: 'षोडशोपचार पूजा', slug: 'shodashopachar-puja', categorySlug: cA, description: 'Sixteen-step traditional Vedic Upachar worship from Avahanam to Pradakshina and Namaskara.', durationMinutes: 60, basePrice: 1100, samagriPrice: 451, appropriateTithi: 'Auspicious Tithis', suitableWeekday: 'All Days' },
  { title: 'Ganpati Puja', titleMr: 'गणपती पूजा', slug: 'ganpati-puja', categorySlug: cA, description: 'Vedic Ganpati worship with Durva, Red Flowers, Atharvashirsha, and Modak Naivedya for obstacle removal.', durationMinutes: 60, basePrice: 1100, samagriPrice: 451, appropriateTithi: 'Chaturthi / Any auspicious start', suitableWeekday: 'Tuesday, Wednesday' },
  { title: 'Kuldaivat Puja', titleMr: 'कुलदैवत पूजा', slug: 'kuldaivat-puja', categorySlug: cA, description: 'Ancestral family deity (Kuldaivat) worship as per Deshastha, Chitpavan, Karhade, or regional Kulachar.', durationMinutes: 90, basePrice: 1500, samagriPrice: 551, requiresGurujiVerification: true },
  { title: 'Kulswamini Puja', titleMr: 'कुलस्वामिनी पूजा', slug: 'kulswamini-puja', categorySlug: cA, description: 'Traditional family Goddess (Kulswamini) worship with Haldi-Kumkum, Oti Bharani, and Naivedya.', durationMinutes: 90, basePrice: 1500, samagriPrice: 551, suitableWeekday: 'Tuesday, Friday', requiresGurujiVerification: true },
  { title: 'Tulsi Puja', titleMr: 'तुळशी पूजा', slug: 'tulsi-puja', categorySlug: cA, description: 'Daily and Kartik worship of sacred Vrinda Tulsi for household harmony and purity.', durationMinutes: 30, basePrice: 501, samagriPrice: 251, suitableWeekday: 'Thursday, Friday' },
  { title: 'Deep Puja', titleMr: 'दीप पूजा', slug: 'deep-puja', categorySlug: cA, description: 'Worship of sacred oil/ghee lamps (especially on Ashadh Amavasya / Deepavali) for wisdom and prosperity.', durationMinutes: 45, basePrice: 751, samagriPrice: 301 },
  { title: 'Audumbar Puja', titleMr: 'औदुंबर पूजा', slug: 'audumbar-puja', categorySlug: cA, description: 'Worship of the sacred Audumbar (Ficus racemosa) tree associated with Lord Dattatreya.', durationMinutes: 45, basePrice: 751, samagriPrice: 301, suitableWeekday: 'Thursday' },
  { title: 'Vatvruksha Puja', titleMr: 'वटवृक्ष पूजा', slug: 'vatvruksha-puja', categorySlug: cA, description: 'Sacred Banyan tree worship for longevity, stability, and family well-being.', durationMinutes: 45, basePrice: 751, samagriPrice: 301 },
  { title: 'Surya Narayan Puja', titleMr: 'सूर्यनारायण पूजा', slug: 'surya-narayan-puja', categorySlug: cA, description: 'Vedic Sun God worship with Arghya, Rakta Chandan, and Aditya Hridaya for health and vitality.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, suitableWeekday: 'Sunday' },
  { title: 'Shami Puja', titleMr: 'शमी पूजा', slug: 'shami-puja', categorySlug: cA, description: 'Traditional worship of the sacred Shami tree (Prosopis cineraria) for victory and Shani pacification.', durationMinutes: 45, basePrice: 751, samagriPrice: 301, suitableWeekday: 'Saturday / Vijayadashami' },

  // B. Deity Pujas (13–32)
  { title: 'Satyanarayan Puja', titleMr: 'सत्यनारायण पूजा', slug: 'satyanarayan-puja', categorySlug: cB, description: 'Traditional Shri Satyanarayan Mahapuja and five-chapter Katha with Sapad Bhaksha Prasad.', durationMinutes: 120, basePrice: 2100, samagriPrice: 651, appropriateTithi: 'Purnima / Ekadashi', suitableWeekday: 'Thursday, Monday' },
  { title: 'Vishnu Puja', titleMr: 'विष्णू पूजा', slug: 'vishnu-puja', categorySlug: cB, description: 'Shodashopachar worship of Lord Maha Vishnu with Tulsi Patra and Vishnu Sahasranama.', durationMinutes: 90, basePrice: 1500, samagriPrice: 501, suitableWeekday: 'Thursday' },
  { title: 'Lakshmi Puja', titleMr: 'लक्ष्मी पूजा', slug: 'lakshmi-puja', categorySlug: cB, description: 'Vedic Goddess Lakshmi worship for abundance, peace, and righteous prosperity.', durationMinutes: 90, basePrice: 1500, samagriPrice: 551, suitableWeekday: 'Friday' },
  { title: 'Mahalakshmi Puja', titleMr: 'महालक्ष्मी पूजा', slug: 'mahalakshmi-puja', categorySlug: cB, description: 'Elaborate Ashtalakshmi / Mahalakshmi worship with Shri Sukta recitation.', durationMinutes: 120, basePrice: 2100, samagriPrice: 701, suitableWeekday: 'Friday' },
  { title: 'Mahadev Puja', titleMr: 'महादेव पूजा', slug: 'mahadev-puja', categorySlug: cB, description: 'Traditional Shiva Pujan with Bel Patra, Bhasma, and Panchamrit.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, suitableWeekday: 'Monday' },
  { title: 'Rudrabhishek', titleMr: 'रुद्राभिषेक', slug: 'rudrabhishek', categorySlug: cB, description: 'Vedic Shri Rudram (Namakam-Chamakam) Abhishek on Shivling with milk, curd, honey, and Bilva.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, suitableWeekday: 'Monday' },
  { title: 'Laghurudra', titleMr: 'लघुरुद्र', slug: 'laghurudra', categorySlug: cB, description: '121 Rudra Avartan Vedic Abhishek performed by trained Vedic Pandits.', durationMinutes: 240, basePrice: 7500, samagriPrice: 1500, suitableWeekday: 'Monday', requiresGurujiVerification: true },
  { title: 'Maharudra', titleMr: 'महारुद्र', slug: 'maharudra', categorySlug: cB, description: '1,331 Rudra Avartan grand Vedic Shiva Anushthan with Havan.', durationMinutes: 480, basePrice: 21000, samagriPrice: 4500, suitableWeekday: 'Monday', requiresGurujiVerification: true },
  { title: 'Mahamrityunjaya Jaap', titleMr: 'महामृत्युंजय जप', slug: 'mahamrityunjaya-jaap', categorySlug: cB, description: 'Sankalpit Vedic recitation of the Mahamrityunjaya Mantra for health and longevity.', durationMinutes: 180, basePrice: 5100, samagriPrice: 801, suitableWeekday: 'Monday', requiresGurujiVerification: true },
  { title: 'Hanuman Puja', titleMr: 'हनुमान पूजा', slug: 'hanuman-puja', categorySlug: cB, description: 'Worship of Lord Maruti with Shendur, Rui leaves, and Hanuman Chalisa / Sundarkand.', durationMinutes: 60, basePrice: 1100, samagriPrice: 351, suitableWeekday: 'Tuesday, Saturday' },
  { title: 'Datta Puja', titleMr: 'दत्त पूजा', slug: 'datta-puja', categorySlug: cB, description: 'Traditional worship of Shri Dattatreya Maharaj with Gurucharitra Parayan Sankalp.', durationMinutes: 75, basePrice: 1500, samagriPrice: 451, suitableWeekday: 'Thursday' },
  { title: 'Swami Samarth Puja', titleMr: 'स्वामी समर्थ पूजा', slug: 'swami-samarth-puja', categorySlug: cB, description: 'Devotional worship of Shri Swami Samarth Maharaj (Akkalkot) with Taraka Mantra.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, suitableWeekday: 'Thursday' },
  { title: 'Vitthal-Rukmini Puja', titleMr: 'विठ्ठल-रुक्मिणी पूजा', slug: 'vitthal-rukmini-puja', categorySlug: cB, description: 'Pandharpur Warkari-tradition worship of Shri Vitthal and Rukmini Mata with Tulsi.', durationMinutes: 75, basePrice: 1500, samagriPrice: 451, appropriateTithi: 'Ekadashi' },
  { title: 'Khandoba Puja', titleMr: 'खंडोबा पूजा', slug: 'khandoba-puja', categorySlug: cB, description: 'Traditional Maharashtra worship of Shri Martand Bhairav (Khandoba) with Bhandara (turmeric) and Tali.', durationMinutes: 75, basePrice: 1500, samagriPrice: 451, suitableWeekday: 'Sunday' },
  { title: 'Bhairavnath Puja', titleMr: 'भैरवनाथ पूजा', slug: 'bhairavnath-puja', categorySlug: cB, description: 'Traditional worship of Shri Kalbhairav / Bhairavnath for protection and courage.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, appropriateTithi: 'Ashtami', suitableWeekday: 'Sunday, Tuesday' },
  { title: 'Durga Puja', titleMr: 'दुर्गा पूजा', slug: 'durga-puja', categorySlug: cB, description: 'Shodashopachar worship of Goddess Durga with Kumkumarchana and Devi Sukta.', durationMinutes: 90, basePrice: 1800, samagriPrice: 551, appropriateTithi: 'Ashtami / Navami', suitableWeekday: 'Tuesday, Friday' },
  { title: 'Durga Saptashati', titleMr: 'दुर्गा सप्तशती पाठ', slug: 'durga-saptashati', categorySlug: cB, description: 'Complete 700-verse Chandi Path (Devi Mahatmya) recitation by qualified Acharya.', durationMinutes: 180, basePrice: 3100, samagriPrice: 751, requiresGurujiVerification: true },
  { title: 'Ambabai Puja', titleMr: 'अंबाबाई पूजा', slug: 'ambabai-puja', categorySlug: cB, description: 'Kolhapur Shri Mahalakshmi / Ambabai traditional worship with Oti and Kumkumarchana.', durationMinutes: 75, basePrice: 1500, samagriPrice: 501, suitableWeekday: 'Friday' },
  { title: 'Renuka Mata Puja', titleMr: 'रेणुका माता पूजा', slug: 'renuka-mata-puja', categorySlug: cB, description: 'Mahur-tradition worship of Shri Renuka Mata (Kulswamini) with Devi Sukta.', durationMinutes: 75, basePrice: 1500, samagriPrice: 501, suitableWeekday: 'Tuesday, Friday' },
  { title: 'Ganesh Atharvashirsha', titleMr: 'गणेश अथर्वशीर्ष आवर्तन', slug: 'ganesh-atharvashirsha', categorySlug: cB, description: '21 or 108 Avartan recitation of Shri Ganpati Atharvashirsha with Abhishek.', durationMinutes: 90, basePrice: 1500, samagriPrice: 451, appropriateTithi: 'Chaturthi', suitableWeekday: 'Tuesday, Wednesday' },

  // C. Festivals / Vratas (33–63)
  { title: 'Gudi Padwa Puja', titleMr: 'गुढी पाडवा पूजा', slug: 'gudi-padwa-puja', categorySlug: cC, description: 'Chaitra Shukla Pratipada Hindu New Year Gudi Sthapana, Panchang Shravan, and Neem-Jaggery Naivedya.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, appropriateTithi: 'Chaitra Shukla Pratipada' },
  { title: 'Akshaya Tritiya Puja', titleMr: 'अक्षय्य तृतीया पूजा', slug: 'akshaya-tritiya-puja', categorySlug: cC, description: 'Vaishakh Shukla Tritiya Vishnu-Lakshmi worship and traditional Udakumbha Dan.', durationMinutes: 60, basePrice: 1100, samagriPrice: 451, appropriateTithi: 'Vaishakh Shukla Tritiya' },
  { title: 'Vat Purnima Puja', titleMr: 'वटपौर्णिमा पूजा', slug: 'vat-purnima-puja', categorySlug: cC, description: 'Jyeshtha Purnima Savitri-Satyavan Vrat Katha and Vatvruksha thread-tying ritual.', durationMinutes: 60, basePrice: 1100, samagriPrice: 351, appropriateTithi: 'Jyeshtha Purnima' },
  { title: 'Nag Panchami Puja', titleMr: 'नागपंचमी पूजा', slug: 'nag-panchami-puja', categorySlug: cC, description: 'Shravan Shukla Panchami Ashtanag worship for family protection.', durationMinutes: 45, basePrice: 901, samagriPrice: 301, appropriateTithi: 'Shravan Shukla Panchami' },
  { title: 'Narali Purnima Puja', titleMr: 'नारळी पौर्णिमा पूजा', slug: 'narali-purnima-puja', categorySlug: cC, description: 'Shravan Purnima Varuna Devata worship, Shravani Upakarma, and coconut offering.', durationMinutes: 60, basePrice: 1100, samagriPrice: 351, appropriateTithi: 'Shravan Purnima' },
  { title: 'Shravan Somvar Puja', titleMr: 'श्रावण सोमवार पूजा', slug: 'shravan-somvar-puja', categorySlug: cC, description: 'Sacred Shravan Monday Shiva Abhishek and Shivamuth offering.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, suitableWeekday: 'Monday' },
  { title: 'Mangala Gauri Puja', titleMr: 'मंगळागौरी पूजा', slug: 'mangala-gauri-puja', categorySlug: cC, description: 'Traditional Shravan Tuesday Gauri Puja performed by married women in Maharashtra.', durationMinutes: 90, basePrice: 1500, samagriPrice: 551, suitableWeekday: 'Tuesday' },
  { title: 'Hartalika Puja', titleMr: 'हरतालिका पूजा', slug: 'hartalika-puja', categorySlug: cC, description: 'Bhadrapada Shukla Tritiya Parvati-Shiva Parthiv Linga worship.', durationMinutes: 75, basePrice: 1100, samagriPrice: 451, appropriateTithi: 'Bhadrapada Shukla Tritiya' },
  { title: 'Ganesh Chaturthi Puja', titleMr: 'गणेश चतुर्थी पूजा', slug: 'ganesh-chaturthi-puja', categorySlug: cC, description: 'Bhadrapada Shukla Chaturthi Parthiv Ganpati Pranapratishtha and Shodashopachar Puja.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, appropriateTithi: 'Bhadrapada Shukla Chaturthi' },
  { title: 'Gauri Avahan', titleMr: 'गौरी आवाहन व पूजा', slug: 'gauri-avahan', categorySlug: cC, description: 'Traditional Jyeshtha Gauri Avahan, Pujan, and Visarjan during Ganeshotsav.', durationMinutes: 90, basePrice: 1500, samagriPrice: 551 },
  { title: 'Rishi Panchami Puja', titleMr: 'ऋषीपंचमी पूजा', slug: 'rishi-panchami-puja', categorySlug: cC, description: 'Bhadrapada Shukla Panchami Saptarshi and Arundhati Vrat Puja.', durationMinutes: 60, basePrice: 1100, samagriPrice: 351, appropriateTithi: 'Bhadrapada Shukla Panchami' },
  { title: 'Navratri Ghatasthapana', titleMr: 'नवरात्र घटस्थापना', slug: 'navratri-ghatasthapana', categorySlug: cC, description: 'Ashwin Shukla Pratipada Kalash & Ghatasthapana with wheat-sowing and Devi Avahan.', durationMinutes: 75, basePrice: 1500, samagriPrice: 551, appropriateTithi: 'Ashwin Shukla Pratipada' },
  { title: 'Maha Ashtami Puja', titleMr: 'महाष्टमी पूजा', slug: 'maha-ashtami-puja', categorySlug: cC, description: 'Durgashtami Puja, Kumari Pujan, and Mahalakshmi Gauri worship.', durationMinutes: 90, basePrice: 1800, samagriPrice: 601, appropriateTithi: 'Ashwin Shukla Ashtami' },
  { title: 'Maha Navami Puja', titleMr: 'महानवमी पूजा', slug: 'maha-navami-puja', categorySlug: cC, description: 'Navratri Mahanavami Havan, Ayudha/Shastra Puja, and Purnahuti.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, appropriateTithi: 'Ashwin Shukla Navami' },
  { title: 'Vijayadashami Puja', titleMr: 'विजयादशमी (दसरा) पूजा', slug: 'vijayadashami-puja', categorySlug: cC, description: 'Dussehra Aparajita Puja, Shami Puja, Seemollanghan, and Sone (Apta) exchange.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, appropriateTithi: 'Ashwin Shukla Dashami' },
  { title: 'Kojagiri Puja', titleMr: 'कोजागिरी पौर्णिमा पूजा', slug: 'kojagiri-puja', categorySlug: cC, description: 'Ashwin Purnima Indra-Lakshmi worship with Masala Milk Naivedya under moonlight.', durationMinutes: 60, basePrice: 1500, samagriPrice: 501, appropriateTithi: 'Ashwin Purnima' },
  { title: 'Dhanteras Puja', titleMr: 'धनत्रयोदशी पूजा', slug: 'dhanteras-puja', categorySlug: cC, description: 'Ashwin Krishna Trayodashi Dhanvantari, Kubera, and Yama Deepdan Puja.', durationMinutes: 60, basePrice: 1100, samagriPrice: 451, appropriateTithi: 'Ashwin Krishna Trayodashi' },
  { title: 'Narak Chaturdashi Puja', titleMr: 'नरक चतुर्दशी पूजा', slug: 'narak-chaturdashi-puja', categorySlug: cC, description: 'Abhyanga Snan, Krishna Puja, and traditional Diwali morning ritual.', durationMinutes: 45, basePrice: 901, samagriPrice: 351, appropriateTithi: 'Ashwin Krishna Chaturdashi' },
  { title: 'Diwali Lakshmi Puja', titleMr: 'दिवाळी लक्ष्मीपूजन', slug: 'diwali-lakshmi-puja', categorySlug: cC, description: 'Ashwin Amavasya Lakshmi-Kuber Pujan, Chopda Pujan, and Alakshmi Nissaran.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, appropriateTithi: 'Ashwin Amavasya' },
  { title: 'Balipratipada Puja', titleMr: 'बलिप्रतिपदा (पाडवा) पूजा', slug: 'balipratipada-puja', categorySlug: cC, description: 'Kartik Shukla Pratipada Bali Raja worship, Govardhan Puja, and Aukshan.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, appropriateTithi: 'Kartik Shukla Pratipada' },
  { title: 'Bhau Beej Puja', titleMr: 'भाऊबीज पूजा', slug: 'bhau-beej-puja', categorySlug: cC, description: 'Kartik Shukla Dwitiya Yama-Yamuna Katha and sister-brother Aukshan ritual.', durationMinutes: 45, basePrice: 751, samagriPrice: 301, appropriateTithi: 'Kartik Shukla Dwitiya' },
  { title: 'Tulsi Vivah', titleMr: 'तुळशी विवाह', slug: 'tulsi-vivah', categorySlug: cC, description: 'Kartik Shukla Dwadashi to Purnima ceremonial marriage of Tulsi Vrinda and Shaligram/Krishna.', durationMinutes: 90, basePrice: 1500, samagriPrice: 551, appropriateTithi: 'Kartik Shukla Dwadashi–Purnima' },
  { title: 'Kartiki Ekadashi Puja', titleMr: 'कार्तिकी एकादशी पूजा', slug: 'kartiki-ekadashi-puja', categorySlug: cC, description: 'Prabodhini Ekadashi Shri Vitthal-Vishnu worship.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, appropriateTithi: 'Kartik Shukla Ekadashi' },
  { title: 'Margashirsha Guruvar Mahalakshmi Vrat', titleMr: 'मार्गशीर्ष गुरुवार महालक्ष्मी व्रत', slug: 'margashirsha-guruvar-mahalakshmi-vrat', categorySlug: cC, description: 'Traditional Maharashtra Margashirsha Thursday Mahalakshmi Kalash Puja and Katha.', durationMinutes: 60, basePrice: 1100, samagriPrice: 451, suitableWeekday: 'Thursday' },
  { title: 'Datta Jayanti Puja', titleMr: 'दत्त जयंती पूजा', slug: 'datta-jayanti-puja', categorySlug: cC, description: 'Margashirsha Purnima Shri Dattatreya Janmotsav Puja and Palna.', durationMinutes: 75, basePrice: 1500, samagriPrice: 501, appropriateTithi: 'Margashirsha Purnima' },
  { title: 'Makar Sankranti Puja', titleMr: 'मकर संक्रांती पूजा', slug: 'makar-sankranti-puja', categorySlug: cC, description: 'Surya Makar Rashi Sankraman Puja, Sugad Pujan, and Haldi-Kumkum Vaan.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401 },
  { title: 'Mahashivratri Puja', titleMr: 'महाशिवरात्री पूजा', slug: 'mahashivratri-puja', categorySlug: cC, description: 'Magh Krishna Chaturdashi four-Prahar Shiva Abhishek and Rudra Path.', durationMinutes: 120, basePrice: 2100, samagriPrice: 651, appropriateTithi: 'Magh Krishna Chaturdashi' },
  { title: 'Ram Navami Puja', titleMr: 'राम नवमी पूजा', slug: 'ram-navami-puja', categorySlug: cC, description: 'Chaitra Shukla Navami Madhyanha Shri Ram Janmotsav Puja and Sundarkand.', durationMinutes: 75, basePrice: 1500, samagriPrice: 451, appropriateTithi: 'Chaitra Shukla Navami' },
  { title: 'Hanuman Jayanti Puja', titleMr: 'हनुमान जयंती पूजा', slug: 'hanuman-jayanti-puja', categorySlug: cC, description: 'Chaitra Purnima sunrise Shri Hanuman Janmotsav Puja and Mahabhishek.', durationMinutes: 75, basePrice: 1500, samagriPrice: 451, appropriateTithi: 'Chaitra Purnima' },
  { title: 'Ashadhi Ekadashi Puja', titleMr: 'आषाढी एकादशी पूजा', slug: 'ashadhi-ekadashi-puja', categorySlug: cC, description: 'Devshayani Ekadashi Shri Vitthal-Rukmini Mahapuja.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, appropriateTithi: 'Ashadh Shukla Ekadashi' },
  { title: 'Guru Purnima Puja', titleMr: 'गुरुपौर्णिमा (व्यास पूजा)', slug: 'guru-purnima-puja', categorySlug: cC, description: 'Ashadh Purnima Vyasa Puja and Guru Paduka Pujan.', durationMinutes: 60, basePrice: 1100, samagriPrice: 401, appropriateTithi: 'Ashadh Purnima' },

  // D. Shanti / Havan / Special Pujas (64–77)
  { title: 'Navgraha Shanti', titleMr: 'नवग्रह शांती', slug: 'navgraha-shanti', categorySlug: cD, description: 'Vedic nine-planet pacification Puja and Havan with Navadhanya and Samidha.', durationMinutes: 180, basePrice: 3500, samagriPrice: 1100, requiresGurujiVerification: true },
  { title: 'Vastu Shanti', titleMr: 'वास्तुशांती', slug: 'vastu-shanti', categorySlug: cD, description: 'Vedic Vastupurush Mandal Puja, Kalash Sthapana, and Havan for new or renovated homes.', durationMinutes: 240, basePrice: 5100, samagriPrice: 1800, requiresGurujiVerification: true },
  { title: 'Bhoomi Pujan', titleMr: 'भूमिपूजन', slug: 'bhoomi-pujan', categorySlug: cD, description: 'Foundation-laying Bhumi Devi, Ananta, and Sheshnag Puja before construction.', durationMinutes: 90, basePrice: 2100, samagriPrice: 751, requiresGurujiVerification: true },
  { title: 'Griha Pravesh', titleMr: 'गृहप्रवेश पूजा', slug: 'griha-pravesh', categorySlug: cD, description: 'Auspicious entry ritual into a new home with Dwar Puja, Kalash, Ganpati, and Vastu Havan.', durationMinutes: 180, basePrice: 4100, samagriPrice: 1400, requiresGurujiVerification: true },
  { title: 'Ganesh Yag', titleMr: 'गणेश याग', slug: 'ganesh-yag', categorySlug: cD, description: 'Vedic Ganesh Homam with Atharvashirsha Ahuti for major new beginnings.', durationMinutes: 240, basePrice: 6500, samagriPrice: 1800, requiresGurujiVerification: true },
  { title: 'Chandi Homam', titleMr: 'चंडी होम', slug: 'chandi-homam', categorySlug: cD, description: 'Sacred Durga Saptashati Havan for removal of severe obstacles and negative energies.', durationMinutes: 240, basePrice: 7500, samagriPrice: 2100, requiresGurujiVerification: true },
  { title: 'Navchandi Yag', titleMr: 'नवचंडी याग', slug: 'navchandi-yag', categorySlug: cD, description: 'Nine-fold Durga Saptashati Parayan and grand Havan performed by Vedic Acharyas.', durationMinutes: 480, basePrice: 21000, samagriPrice: 5100, requiresGurujiVerification: true },
  { title: 'Satyanarayan Homam', titleMr: 'सत्यनारायण होम', slug: 'satyanarayan-homam', categorySlug: cD, description: 'Shri Satyanarayan Puja combined with Vedic Agnihotra Havan.', durationMinutes: 180, basePrice: 3500, samagriPrice: 1100, requiresGurujiVerification: true },
  { title: 'Grahan Shanti', titleMr: 'ग्रहण शांती', slug: 'grahan-shanti', categorySlug: cD, description: 'Post-eclipse Nakshatra & Rashi Shanti ritual as per Panchang.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, requiresGurujiVerification: true },
  { title: 'Kalsarpa Shanti', titleMr: 'कालसर्प शांती', slug: 'kalsarpa-shanti', categorySlug: cD, description: 'Vedic Rahu-Ketu & Naga Shanti Puja for Kalsarpa Yoga pacification.', durationMinutes: 180, basePrice: 4100, samagriPrice: 1200, requiresGurujiVerification: true },
  { title: 'Narayan Nagbali', titleMr: 'नारायण नागबली', slug: 'narayan-nagbali', categorySlug: cD, description: 'Traditional three-day Pitru and Sarpa Dosha Nivaran ritual (Trimbakeshwar Vidhi).', durationMinutes: 360, basePrice: 11000, samagriPrice: 2500, requiresGurujiVerification: true },
  { title: 'Tripindi Shraddha', titleMr: 'त्रिपिंडी श्राद्ध', slug: 'tripindi-shraddha', categorySlug: cD, description: 'Three-generation ancestral peace ritual for unsatisfied Pitru souls.', durationMinutes: 180, basePrice: 4500, samagriPrice: 1200, requiresGurujiVerification: true },
  { title: 'Pitru Dosha Shanti', titleMr: 'पितृदोष शांती', slug: 'pitru-dosha-shanti', categorySlug: cD, description: 'Vedic Pitru Gayatri, Tarpan, and Shanti Havan for ancestral blessings.', durationMinutes: 150, basePrice: 3500, samagriPrice: 1100, requiresGurujiVerification: true },
  { title: 'Mahamrityunjaya Homam', titleMr: 'महामृत्युंजय होम', slug: 'mahamrityunjaya-homam', categorySlug: cD, description: 'Vedic Mahamrityunjaya Mantra Jaap followed by healing Havan.', durationMinutes: 240, basePrice: 6500, samagriPrice: 1800, requiresGurujiVerification: true },

  // E. Samskaras / Family Rituals (78–93)
  { title: 'Garbhadhana', titleMr: 'गर्भाधान संस्कार', slug: 'garbhadhana', categorySlug: cE, description: 'First of the Shodasha Samskaras invoking blessings for healthy progeny.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, requiresGurujiVerification: true },
  { title: 'Pumsavana', titleMr: 'पुंसवन संस्कार', slug: 'pumsavana', categorySlug: cE, description: 'Prenatal Vedic Samskara performed in the third month of pregnancy.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, requiresGurujiVerification: true },
  { title: 'Simantonnayana', titleMr: 'सीमन्तोन्नयन (डोहाळे जेवण)', slug: 'simantonnayana', categorySlug: cE, description: 'Traditional prenatal protection and blessing Samskara for the expectant mother.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, requiresGurujiVerification: true },
  { title: 'Jatakarma', titleMr: 'जातकर्म संस्कार', slug: 'jatakarma', categorySlug: cE, description: 'Newborn welcoming Vedic ritual with Medhajanana and blessings.', durationMinutes: 45, basePrice: 1100, samagriPrice: 351, requiresGurujiVerification: true },
  { title: 'Namkaran / Barse', titleMr: 'नामकरण (बारसे)', slug: 'namkaran-barse', categorySlug: cE, description: 'Traditional 12th-day baby naming ceremony (Barse) with Nakshatra-based name.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, requiresGurujiVerification: true },
  { title: 'Nishkramana', titleMr: 'निष्क्रमण संस्कार', slug: 'nishkramana', categorySlug: cE, description: 'Child’s first ceremonial outing under Surya and Chandra darshan.', durationMinutes: 45, basePrice: 1100, samagriPrice: 351, requiresGurujiVerification: true },
  { title: 'Annaprashan', titleMr: 'अन्नप्राशन संस्कार', slug: 'annaprashan', categorySlug: cE, description: 'Baby’s first solid food (Kheer/Payasam) feeding Samskara.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, requiresGurujiVerification: true },
  { title: 'Chudakarana / Jawal', titleMr: 'चूडाकर्म (जावळ)', slug: 'chudakarana-jawal', categorySlug: cE, description: 'First ceremonial tonsure (Mundan / Jawal) Samskara for the child.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, requiresGurujiVerification: true },
  { title: 'Karnavedha', titleMr: 'कर्णवेध संस्कार', slug: 'karnavedha', categorySlug: cE, description: 'Traditional ear-piercing Vedic Samskara with Ganesh Puja.', durationMinutes: 45, basePrice: 1100, samagriPrice: 351, requiresGurujiVerification: true },
  { title: 'Vidyarambha', titleMr: 'विद्यारंभ संस्कार', slug: 'vidyarambha', categorySlug: cE, description: 'Initiation of formal learning with Saraswati and Ganesh Puja.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, requiresGurujiVerification: true },
  { title: 'Upanayana / Munj', titleMr: 'उपनयन (मुंज)', slug: 'upanayana-munj', categorySlug: cE, description: 'Sacred thread (Yajnopavita) and Gayatri Mantra initiation Samskara.', durationMinutes: 240, basePrice: 7500, samagriPrice: 2100, requiresGurujiVerification: true },
  { title: 'Vedarambha', titleMr: 'वेदारंभ संस्कार', slug: 'vedarambha', categorySlug: cE, description: 'Traditional commencement of Vedic study following Upanayana.', durationMinutes: 60, basePrice: 1500, samagriPrice: 451, requiresGurujiVerification: true },
  { title: 'Samavartana', titleMr: 'समावर्तन (सोडमुंज)', slug: 'samavartana', categorySlug: cE, description: 'Traditional completion of Brahmacharyashrama (Sodmunj) ceremony.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651, requiresGurujiVerification: true },
  { title: 'Vivaha Samskara', titleMr: 'विवाह संस्कार', slug: 'vivaha-samskara', categorySlug: cE, description: 'Complete Maharashtra Vedic Wedding ceremony (Simant Pujan, Antarpat, Mangalashtak, Saptapadi).', durationMinutes: 240, basePrice: 11000, samagriPrice: 2500, requiresGurujiVerification: true },
  { title: 'Antyeshti', titleMr: 'अंत्येष्टी संस्कार', slug: 'antyeshti', categorySlug: cE, description: 'Traditional Vedic last rites and Dashakriya guidance.', durationMinutes: 120, basePrice: 2500, samagriPrice: 751, requiresGurujiVerification: true },
  { title: 'Shraddha and Tarpan', titleMr: 'श्राद्ध व तर्पण', slug: 'shraddha-and-tarpan', categorySlug: cE, description: 'Annual Pitru Shraddha, Mahalaya Paksha, and Til-Tarpan ritual.', durationMinutes: 120, basePrice: 2500, samagriPrice: 751, requiresGurujiVerification: true },

  // F. Other Family / Business Pujas (94–102)
  { title: 'Vehicle Puja', titleMr: 'वाहन पूजा', slug: 'vehicle-puja', categorySlug: cF, description: 'New two-wheeler, four-wheeler, or commercial vehicle Swastik, Nimbu-Mirchi, and Ganesh Puja.', durationMinutes: 30, basePrice: 751, samagriPrice: 301 },
  { title: 'Shop Opening Puja', titleMr: 'दुकान उद्घाटन पूजा', slug: 'shop-opening-puja', categorySlug: cF, description: 'Auspicious Ganpati, Lakshmi-Kuber, and Vastu Puja for opening a new shop.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651 },
  { title: 'Office Opening Puja', titleMr: 'कार्यालय उद्घाटन पूजा', slug: 'office-opening-puja', categorySlug: cF, description: 'Ganpati, Navgraha, and Lakshmi Puja for a new corporate or business office.', durationMinutes: 90, basePrice: 2500, samagriPrice: 751 },
  { title: 'New Business Puja', titleMr: 'नवीन व्यवसाय पूजा', slug: 'new-business-puja', categorySlug: cF, description: 'Shubharambha Ganpati-Lakshmi and Ledger/Account Puja for a new venture.', durationMinutes: 90, basePrice: 2100, samagriPrice: 651 },
  { title: 'New Equipment / Product Puja', titleMr: 'नवीन यंत्र / उपकरण पूजा', slug: 'new-equipment-product-puja', categorySlug: cF, description: 'Vishwakarma and Ayudha Puja for new machinery, computers, or factory equipment.', durationMinutes: 45, basePrice: 1100, samagriPrice: 351 },
  { title: 'Birthday Aushadhan', titleMr: 'वाढदिवस औक्षण व पूजा', slug: 'birthday-aushadhan', categorySlug: cF, description: 'Traditional Marathi birthday Aukshan, Markandeya/Chiranjivi Smaran, and Ayushya Puja.', durationMinutes: 45, basePrice: 1100, samagriPrice: 351 },
  { title: 'Shashtipoorti Shanti', titleMr: 'षष्ट्यब्दीपूर्ती (साठी) शांती', slug: 'shashtipoorti-shanti', categorySlug: cF, description: '60th-birthday Ugraratha Shanti, Navgraha, and Ayushya Havan.', durationMinutes: 180, basePrice: 5100, samagriPrice: 1500, requiresGurujiVerification: true },
  { title: 'Bhimaratha Shanti', titleMr: 'भीमरथ शांती', slug: 'bhimaratha-shanti', categorySlug: cF, description: '70th-year milestone Bhimaratha Shanti Puja and Havan for health and longevity.', durationMinutes: 180, basePrice: 5100, samagriPrice: 1500, requiresGurujiVerification: true },
  { title: 'Sahasra Chandra Darshan Shanti', titleMr: 'सहस्रचंद्रदर्शन शांती', slug: 'sahasra-chandra-darshan-shanti', categorySlug: cF, description: 'Grand 80+ year (1,000 full moons) Sahasra Chandra Darshan Shanti and family blessing.', durationMinutes: 240, basePrice: 7500, samagriPrice: 2100, requiresGurujiVerification: true },
];
