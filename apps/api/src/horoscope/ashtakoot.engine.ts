import { KundaliChartResult } from './vedic-astrology.engine';

export interface KootaResult {
  name: string;
  maxPoints: number;
  obtainedPoints: number;
  person1Value: string;
  person2Value: string;
  explanation: string;
}

export interface AshtakootResult {
  totalGuna: number;
  maxGuna: number;
  compatibilityLevel: 'EXCELLENT' | 'GOOD' | 'AVERAGE' | 'CHALLENGING';
  compatibilitySummary: string;
  kootas: KootaResult[];
  mangalDosha: {
    person1Manglik: string;
    person2Manglik: string;
    compatible: boolean;
    observation: string;
  };
}

const RASHI_ORDER = [
  'Mesh (Aries)',
  'Vrishabh (Taurus)',
  'Mithun (Gemini)',
  'Kark (Cancer)',
  'Simha (Leo)',
  'Kanya (Virgo)',
  'Tula (Libra)',
  'Vrishchik (Scorpio)',
  'Dhanu (Sagittarius)',
  'Makar (Capricorn)',
  'Kumbh (Aquarius)',
  'Meen (Pisces)',
];

const NAKSHATRA_ORDER = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

// Varna by Rashi index (0..11): Brahmin(4), Kshatriya(3), Vaishya(2), Shudra(1)
const RASHI_VARNA = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4];
const VARNA_NAMES: Record<number, string> = { 4: 'Brahmin', 3: 'Kshatriya', 2: 'Vaishya', 1: 'Shudra' };

// Vashya group by Rashi index
const RASHI_VASHYA = ['Chatushpada', 'Chatushpada', 'Dwipada', 'Jalachara', 'Vanachara', 'Dwipada', 'Dwipada', 'Keeta', 'Dwipada', 'Jalachara', 'Dwipada', 'Jalachara'];

// Gana by Nakshatra index (0..26): Deva, Manushya, Rakshasa
const NAKSHATRA_GANA = [
  'Deva', 'Manushya', 'Rakshasa', 'Manushya', 'Deva', 'Manushya',
  'Deva', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya',
  'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Deva', 'Rakshasa',
  'Rakshasa', 'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Rakshasa',
  'Manushya', 'Manushya', 'Deva',
];

// Nadi by Nakshatra index: Adi, Madhya, Antya
const NAKSHATRA_NADI = [
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya',
];

// Yoni animal by Nakshatra index (14 classes)
const NAKSHATRA_YONI = [
  'Ashwa', 'Gaja', 'Mesha', 'Sarpa', 'Sarpa', 'Shwana',
  'Marjara', 'Mesha', 'Marjara', 'Mushaka', 'Mushaka', 'Gau',
  'Mahisha', 'Vyaghra', 'Mahisha', 'Vyaghra', 'Mriga', 'Mriga',
  'Shwana', 'Vanara', 'Nakula', 'Vanara', 'Simha', 'Ashwa',
  'Simha', 'Gau', 'Gaja',
];

// Rashi Lord: 0=Mars,1=Venus,2=Mercury,3=Moon,4=Sun,5=Mercury,6=Venus,7=Mars,8=Jupiter,9=Saturn,10=Saturn,11=Jupiter
const RASHI_LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];

const PLANET_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

function getRashiIndex(rashi: string): number {
  const idx = RASHI_ORDER.findIndex((r) => r.toLowerCase() === (rashi || '').toLowerCase());
  return idx >= 0 ? idx : 0;
}

function getNakshatraIndex(nak: string): number {
  const idx = NAKSHATRA_ORDER.findIndex((n) => (nak || '').toLowerCase().includes(n.toLowerCase()));
  return idx >= 0 ? idx : 0;
}

export function calculateAshtakootMilan(chart1: KundaliChartResult, chart2: KundaliChartResult): AshtakootResult {
  const r1 = getRashiIndex(chart1.moonSign);
  const r2 = getRashiIndex(chart2.moonSign);
  const n1 = getNakshatraIndex(chart1.nakshatra);
  const n2 = getNakshatraIndex(chart2.nakshatra);

  // 1. Varna (Max 1)
  const v1 = RASHI_VARNA[r1];
  const v2 = RASHI_VARNA[r2];
  const varnaPts = v1 >= v2 ? 1 : 0;

  // 2. Vashya (Max 2)
  const va1 = RASHI_VASHYA[r1];
  const va2 = RASHI_VASHYA[r2];
  const vashyaPts = va1 === va2 ? 2 : (va1 === 'Dwipada' && va2 === 'Chatushpada') || (va2 === 'Dwipada' && va1 === 'Chatushpada') ? 1 : 1;

  // 3. Tara (Max 3)
  const taraDiff = ((n2 - n1 + 27) % 27) % 9;
  const taraAuspicious = [1, 2, 4, 6, 8, 0].includes(taraDiff);
  const taraPts = taraAuspicious ? 3 : 1;

  // 4. Yoni (Max 4)
  const y1 = NAKSHATRA_YONI[n1];
  const y2 = NAKSHATRA_YONI[n2];
  const yoniPts = y1 === y2 ? 4 : 2;

  // 5. Graha Maitri (Max 5)
  const l1 = RASHI_LORD[r1];
  const l2 = RASHI_LORD[r2];
  let maitriPts = 1;
  if (l1 === l2) {
    maitriPts = 5;
  } else {
    const f1 = PLANET_FRIENDS[l1]?.includes(l2);
    const f2 = PLANET_FRIENDS[l2]?.includes(l1);
    if (f1 && f2) maitriPts = 5;
    else if (f1 || f2) maitriPts = 4;
    else maitriPts = 1;
  }

  // 6. Gana (Max 6)
  const g1 = NAKSHATRA_GANA[n1];
  const g2 = NAKSHATRA_GANA[n2];
  let ganaPts = 0;
  if (g1 === g2) ganaPts = 6;
  else if ((g1 === 'Deva' && g2 === 'Manushya') || (g1 === 'Manushya' && g2 === 'Deva')) ganaPts = 5;
  else if (g1 === 'Rakshasa' || g2 === 'Rakshasa') ganaPts = 1;

  // 7. Bhakoot (Max 7)
  const rashiDist = ((r2 - r1 + 12) % 12) + 1;
  const inauspiciousBhakoot = [2, 5, 6, 8, 9, 12].includes(rashiDist);
  const bhakootPts = inauspiciousBhakoot ? 0 : 7;

  // 8. Nadi (Max 8)
  const nd1 = NAKSHATRA_NADI[n1];
  const nd2 = NAKSHATRA_NADI[n2];
  const nadiPts = nd1 !== nd2 ? 8 : 0;

  const kootas: KootaResult[] = [
    { name: 'Varna', maxPoints: 1, obtainedPoints: varnaPts, person1Value: VARNA_NAMES[v1], person2Value: VARNA_NAMES[v2], explanation: varnaPts === 1 ? 'Spiritual and ego compatibility is harmonious.' : 'Minor temperament adjustment advised.' },
    { name: 'Vashya', maxPoints: 2, obtainedPoints: vashyaPts, person1Value: va1, person2Value: va2, explanation: vashyaPts === 2 ? 'Strong mutual attraction and understanding.' : 'Balanced mutual influence.' },
    { name: 'Tara', maxPoints: 3, obtainedPoints: taraPts, person1Value: chart1.nakshatra, person2Value: chart2.nakshatra, explanation: taraPts === 3 ? 'Auspicious birth star harmony for longevity and fortune.' : 'Moderate Nakshatra Tara alignment.' },
    { name: 'Yoni', maxPoints: 4, obtainedPoints: yoniPts, person1Value: y1, person2Value: y2, explanation: yoniPts === 4 ? 'Deep natural affinity and mutual comfort.' : 'Good biological and emotional rapport.' },
    { name: 'Graha Maitri', maxPoints: 5, obtainedPoints: maitriPts, person1Value: l1, person2Value: l2, explanation: maitriPts >= 4 ? 'Planetary lords of Moon signs are friendly.' : 'Different mental approaches; communication helps.' },
    { name: 'Gana', maxPoints: 6, obtainedPoints: ganaPts, person1Value: g1, person2Value: g2, explanation: ganaPts >= 5 ? 'Temperament and lifestyle values align well.' : 'Different Ganas; patience strengthens bond.' },
    { name: 'Bhakoot', maxPoints: 7, obtainedPoints: bhakootPts, person1Value: chart1.moonSign, person2Value: chart2.moonSign, explanation: bhakootPts === 7 ? 'Favorable Moon-sign distance for family prosperity.' : 'Traditional Bhakoot sensitivity; Graha Shanti recommended.' },
    { name: 'Nadi', maxPoints: 8, obtainedPoints: nadiPts, person1Value: nd1, person2Value: nd2, explanation: nadiPts === 8 ? 'Different Nadis indicate strong vitality and progeny harmony.' : 'Same Nadi (Nadi Dosha) — traditional Vedic remedy advised.' },
  ];

  const totalGuna = kootas.reduce((sum, k) => sum + k.obtainedPoints, 0);
  const compatibilityLevel: AshtakootResult['compatibilityLevel'] =
    totalGuna >= 28 ? 'EXCELLENT' : totalGuna >= 21 ? 'GOOD' : totalGuna >= 18 ? 'AVERAGE' : 'CHALLENGING';

  const m1 = (chart1 as any).doshas?.manglikStatus || (chart1 as any).manglikStatus || 'NONE';
  const m2 = (chart2 as any).doshas?.manglikStatus || (chart2 as any).manglikStatus || 'NONE';
  const bothManglik = m1 !== 'NONE' && m2 !== 'NONE';
  const neitherManglik = m1 === 'NONE' && m2 === 'NONE';
  const mangalCompatible = bothManglik || neitherManglik;

  return {
    totalGuna,
    maxGuna: 36,
    compatibilityLevel,
    compatibilitySummary:
      totalGuna >= 24
        ? `Strong Vedic Ashtakoot compatibility (${totalGuna}/36 Gunas).`
        : totalGuna >= 18
        ? `Acceptable Vedic compatibility (${totalGuna}/36 Gunas) with mindful alignment.`
        : `Low Ashtakoot score (${totalGuna}/36 Gunas); traditional Vedic consultation recommended.`,
    kootas,
    mangalDosha: {
      person1Manglik: m1,
      person2Manglik: m2,
      compatible: mangalCompatible,
      observation: mangalCompatible
        ? 'Mangal Dosha status is balanced between both charts.'
        : 'One chart has Mangal Dosha while the other does not; Mangal Shanti Puja is traditionally advised.',
    },
  };
}
