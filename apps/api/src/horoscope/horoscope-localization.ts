import { Logger } from '@nestjs/common';

const logger = new Logger('HoroscopeLocalization');

export type SupportedLang = 'en' | 'mr' | 'hi' | 'gu';

export function normalizeLang(input?: string): SupportedLang {
  const v = (input || '').trim().toLowerCase();
  if (v === 'mr' || v.includes('marathi') || v.includes('मराठी')) return 'mr';
  if (v === 'hi' || v.includes('hindi') || v.includes('हिन्दी') || v.includes('हिंदी')) return 'hi';
  if (v === 'gu' || v.includes('gujarati') || v.includes('ગુજરાતી')) return 'gu';
  return 'en';
}

const LANG_FULL_NAMES: Record<SupportedLang, string> = {
  en: 'English',
  mr: 'Marathi (मराठी)',
  hi: 'Hindi (हिन्दी)',
  gu: 'Gujarati (ગુજરાતી)',
};

export async function translateTextsWithGemini(
  texts: string[],
  targetLang: SupportedLang,
): Promise<string[]> {
  if (targetLang === 'en' || !texts.length) return texts;

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return texts;

  try {
    const prompt = `Translate the following ${texts.length} Vedic astrology and Hindu ritual UI strings naturally into ${LANG_FULL_NAMES[targetLang]}. Preserve planetary terms accurately (Rashi, Lagna, Nakshatra, Dasha, Muhurat, Puja). Return ONLY a JSON array of ${texts.length} translated strings in exact order.\n\nInput JSON:\n${JSON.stringify(texts)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      },
    );
    clearTimeout(timeout);

    if (!res.ok) return texts;
    const json = (await res.json()) as any;
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return texts;
    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed) && parsed.length === texts.length) {
      return parsed.map((v, i) => (typeof v === 'string' && v.trim() ? v.trim() : texts[i]));
    }
  } catch (err: any) {
    logger.warn(`Gemini translation fallback (${targetLang}): ${err?.message || 'timeout'}`);
  }
  return texts;
}

const RASHI_LOCALIZED: Record<string, { mr: string; hi: string; gu: string }> = {
  'Mesha (Aries)': { mr: 'मेष', hi: 'मेष', gu: 'મેષ' },
  'Vrishabh (Taurus)': { mr: 'वृषभ', hi: 'वृषभ', gu: 'વૃષભ' },
  'Mithun (Gemini)': { mr: 'मिथुन', hi: 'मिथुन', gu: 'મિથુન' },
  'Karka (Cancer)': { mr: 'कर्क', hi: 'कर्क', gu: 'કર્ક' },
  'Simha (Leo)': { mr: 'सिंह', hi: 'सिंह', gu: 'સિંહ' },
  'Kanya (Virgo)': { mr: 'कन्या', hi: 'कन्या', gu: 'કન્યા' },
  'Tula (Libra)': { mr: 'तुळ', hi: 'तुला', gu: 'તુલા' },
  'Vrishchik (Scorpio)': { mr: 'वृश्चिक', hi: 'वृश्चिक', gu: 'વૃશ્ચિક' },
  'Dhanu (Sagittarius)': { mr: 'धनु', hi: 'धनु', gu: 'ધનુ' },
  'Makar (Capricorn)': { mr: 'मकर', hi: 'मकर', gu: 'મકર' },
  'Kumbha (Aquarius)': { mr: 'कुंभ', hi: 'कुंभ', gu: 'કુંભ' },
  'Meen (Pisces)': { mr: 'मीन', hi: 'मीन', gu: 'મીન' },
};

const PLANET_LOCALIZED: Record<string, { mr: string; hi: string; gu: string }> = {
  SURYA: { mr: 'सूर्य', hi: 'सूर्य', gu: 'સૂર્ય' },
  CHANDRA: { mr: 'चंद्र', hi: 'चंद्र', gu: 'ચંદ્ર' },
  MANGAL: { mr: 'मंगळ', hi: 'मंगल', gu: 'મંગળ' },
  BUDHA: { mr: 'बुध', hi: 'बुध', gu: 'બુધ' },
  GURU: { mr: 'गुरू', hi: 'गुरु', gu: 'ગુરુ' },
  SHUKRA: { mr: 'शुक्र', hi: 'शुक्र', gu: 'શુક્ર' },
  SHANI: { mr: 'शनी', hi: 'शनि', gu: 'શનિ' },
  RAHU: { mr: 'राहू', hi: 'राहु', gu: 'રાહુ' },
  KETU: { mr: 'केतू', hi: 'केतु', gu: 'કેતુ' },
  Surya: { mr: 'सूर्य', hi: 'सूर्य', gu: 'સૂર્ય' },
  Chandra: { mr: 'चंद्र', hi: 'चंद्र', gu: 'ચંદ્ર' },
  Mangal: { mr: 'मंगळ', hi: 'मंगल', gu: 'મંગળ' },
  Budha: { mr: 'बुध', hi: 'बुध', gu: 'બુધ' },
  Guru: { mr: 'गुरू', hi: 'गुरु', gu: 'ગુરુ' },
  Shukra: { mr: 'शुक्र', hi: 'शुक्र', gu: 'શુક્ર' },
  Shani: { mr: 'शनी', hi: 'शनि', gu: 'શનિ' },
  Rahu: { mr: 'राहू', hi: 'राहु', gu: 'રાહુ' },
  Ketu: { mr: 'केतू', hi: 'केतु', gu: 'કેતુ' },
};

const WEEKDAY_LOCALIZED: Record<string, { mr: string; hi: string; gu: string }> = {
  Sunday: { mr: 'रविवार', hi: 'रविवार', gu: 'રવિવાર' },
  Monday: { mr: 'सोमवार', hi: 'सोमवार', gu: 'સોમવાર' },
  Tuesday: { mr: 'मंगळवार', hi: 'मंगलवार', gu: 'મંગળવાર' },
  Wednesday: { mr: 'बुधवार', hi: 'बुधवार', gu: 'બુધવાર' },
  Thursday: { mr: 'गुरुवार', hi: 'गुरुवार', gu: 'ગુરુવાર' },
  Friday: { mr: 'शुक्रवार', hi: 'शुक्रवार', gu: 'શુક્રવાર' },
  Saturday: { mr: 'शनिवार', hi: 'शनिवार', gu: 'શનિવાર' },
};

const PAKSHA_LOCALIZED: Record<string, { mr: string; hi: string; gu: string }> = {
  'Shukla Paksha': { mr: 'शुक्ल पक्ष', hi: 'शुक्ल पक्ष', gu: 'શુક્લ પક્ષ' },
  'Krishna Paksha': { mr: 'कृष्ण पक्ष', hi: 'कृष्ण पक्ष', gu: 'કૃષ્ણ પક્ષ' },
  Amavasya: { mr: 'अमावस्या', hi: 'अमावस्या', gu: 'અમાવસ્યા' },
  Purnima: { mr: 'पौर्णिमा', hi: 'पूर्णिमा', gu: 'પૂર્ણિમા' },
  Pratipada: { mr: 'प्रतिपदा', hi: 'प्रतिपदा', gu: 'પ્રતિપદા' },
  Dwitiya: { mr: 'द्वितीया', hi: 'द्वितीया', gu: 'દ્વિતીયા' },
  Tritiya: { mr: 'तृतीया', hi: 'तृतीया', gu: 'તૃતીયા' },
  Chaturthi: { mr: 'चतुर्थी', hi: 'चतुर्थी', gu: 'ચતુર્થી' },
  Panchami: { mr: 'पंचमी', hi: 'पंचमी', gu: 'પંચમી' },
  Shashthi: { mr: 'षष्ठी', hi: 'षष्ठी', gu: 'ષષ્ઠી' },
  Saptami: { mr: 'सप्तमी', hi: 'सप्तमी', gu: 'સપ્તમી' },
  Ashtami: { mr: 'अष्टमी', hi: 'अष्टमी', gu: 'અષ્ટમી' },
  Navami: { mr: 'नवमी', hi: 'नवमी', gu: 'નવમી' },
  Dashami: { mr: 'दशमी', hi: 'दशमी', gu: 'દશમી' },
  Ekadashi: { mr: 'एकादशी', hi: 'एकादशी', gu: 'એકાદશી' },
  Dwadashi: { mr: 'द्वादशी', hi: 'द्वादशी', gu: 'દ્વાદશી' },
  Trayodashi: { mr: 'त्रयोदशी', hi: 'त्रयोदशी', gu: 'ત્રયોદશી' },
  Chaturdashi: { mr: 'चतुर्दशी', hi: 'चतुर्दशी', gu: 'ચતુર્દશી' },
};

export function localizeRashiName(name: string, lang: SupportedLang): string {
  if (lang === 'en') return name;
  return RASHI_LOCALIZED[name]?.[lang] || name;
}

export function localizePlanetName(name: string, lang: SupportedLang): string {
  if (lang === 'en') return name;
  const clean = name.split('(')[0].trim();
  return PLANET_LOCALIZED[clean]?.[lang] || PLANET_LOCALIZED[name]?.[lang] || clean;
}

export function localizePanchang(panchang: any, lang: SupportedLang) {
  if (!panchang || lang === 'en') return panchang;
  let tithi = String(panchang.tithi || '');
  for (const [k, v] of Object.entries(PAKSHA_LOCALIZED)) {
    tithi = tithi.replace(new RegExp(k, 'gi'), v[lang]);
  }
  const vara = WEEKDAY_LOCALIZED[panchang.vara]?.[lang] || panchang.vara;
  const convention =
    lang === 'mr'
      ? 'लाहिरी चित्रापक्ष अयनांश (निरयण)'
      : lang === 'hi'
      ? 'लाहिरी चित्रापक्ष अयनांश (निरयण)'
      : 'લાહિરી ચિત્રાપક્ષ અયનાંશ (નિરયણ)';
  return {
    ...panchang,
    vara,
    tithi,
    convention,
  };
}

export function localizeTone(tone: string, lang: SupportedLang): string {
  if (lang === 'en') return tone;
  const map: Record<string, Record<Exclude<SupportedLang, 'en'>, string>> = {
    AUSPICIOUS: { mr: 'अत्यंत शुभ', hi: 'अत्यंत शुभ', gu: 'અત્યંત શુભ' },
    BALANCED: { mr: 'संतुलित', hi: 'संतुलित', gu: 'સંતુલિત' },
    REFLECTIVE: { mr: 'चिंतनशील', hi: 'चिंतनशील', gu: 'ચિંતનશીલ' },
  };
  return map[tone]?.[lang] || tone;
}

export function buildDeterministicLocalizedHoroscope(params: {
  lang: SupportedLang;
  chart: any;
  horoscope: any;
}) {
  const { lang, chart, horoscope } = params;
  if (lang === 'en') return horoscope;

  const moonSign = localizeRashiName(chart.moonSign, lang);
  const lagna = localizeRashiName(chart.ascendant, lang);
  const transitMoonSign = localizeRashiName(horoscope.chandraBala?.transitMoonSign || chart.moonSign, lang);
  const maha = localizePlanetName(chart.currentMahadasha || '', lang);
  const antar = localizePlanetName(chart.currentAntardasha || '', lang);
  const houseMoon = horoscope.chandraBala?.houseFromNatalMoon || 1;
  const chandraFav = Boolean(horoscope.chandraBala?.favorable);
  const sunTransit = (horoscope.transits || []).find((t: any) => t.planet === 'SURYA');
  const mercTransit = (horoscope.transits || []).find((t: any) => t.planet === 'BUDHA');
  const venTransit = (horoscope.transits || []).find((t: any) => t.planet === 'SHUKRA');
  const jupTransit = (horoscope.transits || []).find((t: any) => t.planet === 'GURU');

  const sunSign = localizeRashiName(sunTransit?.transitSign || '', lang);
  const mercSign = localizeRashiName(mercTransit?.transitSign || '', lang);
  const venSign = localizeRashiName(venTransit?.transitSign || '', lang);
  const jupHouse = jupTransit?.houseFromMoon || 1;

  if (lang === 'mr') {
    const headline =
      horoscope.overallTone === 'AUSPICIOUS'
        ? `${moonSign} राशीसाठी शुभ चंद्र गोचर व प्रगतीकारक दिवस`
        : horoscope.overallTone === 'REFLECTIVE'
        ? `${moonSign} राशीच्या ${houseMoon} व्या भावातील चंद्र गोचर: संयम आणि चिंतन`
        : `${moonSign} राशी (${chart.nakshatra}) साठी संतुलित ग्रहमान व स्थिर फल`;

    const generalOverview = `तुमच्या जन्मकुंडलीत जन्मचंद्र ${moonSign} राशीत (${chart.nakshatra} नक्षत्र, चरण ${chart.nakshatraPada}) आणि लग्न ${lagna} आहे. आज चंद्र ${transitMoonSign} राशीतून तुमच्या राशीच्या ${houseMoon} व्या भावात भ्रमण करत असून सध्या ${maha} महादशा व ${antar} अंतर्दशा सुरू आहे. ${
      chandraFav
        ? 'आजचे चंद्रबळ अनुकूल असल्यामुळे कामात स्पष्टता आणि सकारात्मक ऊर्जा राहील.'
        : 'आज चंद्र गोचर संयमाचे संकेत देत आहे; महत्त्वाचे निर्णय शांत विचाराने घ्या.'
    }${chart.sadeSati?.active ? ` सध्या शनीची साडेसाती (${chart.sadeSati.phase}) सुरू असल्याने शिस्तबद्ध प्रयत्न फलदायी ठरतील.` : ''}`;

    const careerAnalysis = `आज सूर्य (${sunSign || moonSign}) आणि बुध (${mercSign || moonSign}) तुमच्या कर्म व लाभ क्षेत्रावर प्रभाव टाकत आहेत. ${maha} महादशेच्या प्रभावामुळे ${
      [3, 6, 10, 11].includes(sunTransit?.houseFromMoon || 1)
        ? 'वरिष्ठांचे सहकार्य आणि कार्यक्षेत्रात नवीन संधी मिळण्याचे योग आहेत.'
        : 'कागदपत्रे, वेळापत्रक आणि व्यावसायिक संवादात अचूकता जपा.'
    }`;

    const financeAnalysis = `शुक्र ग्रह आज ${venSign || moonSign} राशीत (राशीपासून ${venTransit?.houseFromMoon || 1} वा भाव) भ्रमण करत आहे. ${
      venTransit?.effect === 'SENSITIVE'
        ? 'अनावश्यक खर्च टाळा आणि मोठी गुंतवणूक करण्यापूर्वी तज्ज्ञांचा किंवा घरातील ज्येष्ठांचा सल्ला घ्या.'
        : 'आर्थिक नियोजन, बचत आणि कुटुंबासाठी आवश्यक खरेदीसाठी दिवस अनुकूल आहे.'
    }`;

    const relationshipsAnalysis = `${
      chart.manglikDosh?.status !== 'NONE'
        ? 'कुंडलीतील मंगळ प्रभावामुळे जोडीदार व कुटुंबीयांशी बोलताना मृदू व संयमी भाषा वापरा. '
        : ''
    }${houseMoon} व्या भावातील चंद्र घरगुती एकोपा आणि स्नेह वाढवणारा आहे; ज्येष्ठांचा आशीर्वाद लाभेल.`;

    const healthAnalysis = `${
      [4, 8, 12].includes(houseMoon)
        ? 'आज हलका सात्विक आहार, पुरेसे पाणी आणि मानसिक विश्रांती याकडे विशेष लक्ष द्या.'
        : 'प्रकृती स्थिर व उत्साहवर्धक राहील; सकाळचा प्राणायाम आणि नियमित दिनचर्या आरोग्यदायी ठरेल.'
    }`;

    const chandraSummary = chandraFav
      ? `${moonSign} राशीपासून ${houseMoon} व्या भावातील चंद्र आज उत्तम चंद्रबळ देत आहे.`
      : `${moonSign} राशीपासून ${houseMoon} व्या भावात चंद्र भ्रमण करत असल्याने शांतता आणि संयम ठेवा.`;

    const favorableWindow = chandraFav
      ? 'सकाळी ०८:३० ते ११:३० (शुभ मुहूर्त)'
      : 'दुपारी ११:४५ ते १२:३५ (अभिजित मुहूर्त)';

    const cautionWindow = 'राहुकाळात महत्त्वाचे आर्थिक व्यवहार किंवा वादविवाद टाळा.';

    const guidanceNote = `गुरूच्या ${jupHouse} व्या भावातील स्थितीनुसार वैदिक ज्योतिष हे आत्मचिंतन आणि योग्य दिशादर्शनासाठी मार्गदर्शन करते.`;

    return {
      ...horoscope,
      overallTone: localizeTone(horoscope.overallTone, lang),
      headline,
      generalOverview,
      careerAnalysis,
      financeAnalysis,
      relationshipsAnalysis,
      healthAnalysis,
      favorableWindow,
      cautionWindow,
      guidanceNote,
      chandraBala: {
        ...horoscope.chandraBala,
        summary: chandraSummary,
      },
    };
  }

  if (lang === 'hi') {
    const headline =
      horoscope.overallTone === 'AUSPICIOUS'
        ? `${moonSign} राशि के लिए शुभ चंद्र गोचर एवं प्रगतिशील दिन`
        : horoscope.overallTone === 'REFLECTIVE'
        ? `${moonSign} राशि से ${houseMoon}वें भाव में चंद्र: संयम व मनन का समय`
        : `${moonSign} राशि (${chart.nakshatra}) के लिए संतुलित ग्रह-स्थिति`;

    const generalOverview = `आपकी जन्मकुंडली में जन्म चंद्र ${moonSign} राशि (${chart.nakshatra} नक्षत्र, चरण ${chart.nakshatraPada}) और लग्न ${lagna} है। आज चंद्रमा ${transitMoonSign} राशि से आपके ${houseMoon}वें भाव में गोचर कर रहे हैं और वर्तमान में ${maha} महादशा एवं ${antar} अंतर्दशा चल रही है। ${
      chandraFav
        ? 'आज चंद्रबल अनुकूल होने से कार्यों में स्पष्टता और सकारात्मक ऊर्जा बनी रहेगी।'
        : 'आज धैर्य और शांत चित्त से निर्णय लेना आपके लिए श्रेष्ठ रहेगा।'
    }`;

    const careerAnalysis = `सूर्य (${sunSign || moonSign}) और बुध (${mercSign || moonSign}) आज आपके कार्यक्षेत्र को प्रभावित कर रहे हैं। ${maha} महादशा के साथ कार्य में अनुशासन और स्पष्ट संवाद से लाभ होगा।`;
    const financeAnalysis = `शुक्र आज ${venSign || moonSign} राशि (राशि से ${venTransit?.houseFromMoon || 1}वें भाव) में गोचर कर रहे हैं। ${
      venTransit?.effect === 'SENSITIVE'
        ? 'अनावश्यक खर्च पर नियंत्रण रखें और बड़े निवेश सोच-समझकर करें।'
        : 'वित्तीय योजना और पारिवारिक बचत के लिए दिन अनुकूल है।'
    }`;
    const relationshipsAnalysis = `${
      chart.manglikDosh?.status !== 'NONE'
        ? 'कुंडली में मंगल प्रभाव के कारण पारिवारिक संवाद में सौम्यता बनाए रखें। '
        : ''
    }${houseMoon}वें भाव का चंद्रमा परिवार में सामंजस्य और स्नेह बढ़ाता है।`;
    const healthAnalysis = `${
      [4, 8, 12].includes(houseMoon)
        ? 'हल्का सात्विक भोजन, पर्याप्त जल और विश्राम पर ध्यान दें।'
        : 'ऊर्जा का स्तर सामान्य व शुभ रहेगा; प्रातः प्राणायाम से लाभ होगा।'
    }`;
    const chandraSummary = chandraFav
      ? `${moonSign} राशि से ${houseMoon}वें भाव का चंद्र आज अनुकूल चंद्रबल प्रदान कर रहा है।`
      : `${moonSign} राशि से ${houseMoon}वें भाव में चंद्र गोचर के कारण धैर्य बनाए रखें।`;

    return {
      ...horoscope,
      overallTone: localizeTone(horoscope.overallTone, lang),
      headline,
      generalOverview,
      careerAnalysis,
      financeAnalysis,
      relationshipsAnalysis,
      healthAnalysis,
      favorableWindow: chandraFav ? 'प्रातः 08:30 – 11:30 (शुभ मुहूर्त)' : 'दोपहर 11:45 – 12:35 (अभिजित मुहूर्त)',
      cautionWindow: 'राहुकाल में बड़े आर्थिक निर्णय या विवाद से बचें।',
      guidanceNote: 'वैदिक ज्योतिष आध्यात्मिक मार्गदर्शन और सचेत निर्णय लेने में सहायक है।',
      chandraBala: {
        ...horoscope.chandraBala,
        summary: chandraSummary,
      },
    };
  }

  // Gujarati (gu)
  return {
    ...horoscope,
    overallTone: localizeTone(horoscope.overallTone, lang),
    headline: `${moonSign} રાશિ (${chart.nakshatra}) માટે આજનું વૈદિક રાશિફળ`,
    generalOverview: `તમારી જન્મકુંડળીમાં જન્મચંદ્ર ${moonSign} રાશિ (${chart.nakshatra}, ચરણ ${chart.nakshatraPada}) અને લગ્ન ${lagna} છે. આજે ચંદ્ર ${transitMoonSign} રાશિમાં ${houseMoon}માં ભાવે ભ્રમણ કરે છે અને હાલમાં ${maha} મહાદશા અને ${antar} અંતર્દશા ચાલે છે.`,
    careerAnalysis: `સૂર્ય (${sunSign || moonSign}) અને બુધ (${mercSign || moonSign}) આજે તમારા કાર્યક્ષેત્રમાં માર્ગદર્શન આપે છે; વ્યવસ્થિત આયોજનથી સફળતા મળશે.`,
    financeAnalysis: `શુક્ર આજે ${venSign || moonSign} રાશિમાં ભ્રમણ કરે છે. ખર્ચ અને બચત વચ્ચે સંતુલન જાળવવું લાભદાયી રહેશે.`,
    relationshipsAnalysis: `પરિવાર અને પ્રિયજનો સાથે શાંત અને પ્રેમાળ સંવાદ જાળવવાથી ઘરમાં સુમેળ વધશે.`,
    healthAnalysis: `નિયમિત પ્રાણાયામ અને હળવો સાત્વિક આહાર તમારી ઊર્જા જાળવી રાખશે.`,
    favorableWindow: chandraFav ? 'સવારે 08:30 – 11:30 (શુભ મુહૂર્ત)' : 'બપોરે 11:45 – 12:35 (અભિજિત મુહૂર્ત)',
    cautionWindow: 'રાહુકાળ દરમિયાન મોટા આર્થિક નિર્ણયો ટાળો.',
    guidanceNote: 'વૈદિક જ્યોતિષ આધ્યાત્મિક દ્રષ્ટિ અને યોગ્ય દિશા સૂચવે છે.',
    chandraBala: {
      ...horoscope.chandraBala,
      summary: `${moonSign} રાશિથી ${houseMoon}માં ભાવે ચંદ્ર ગોચર ચાલે છે.`,
    },
  };
}

export function getLocalizedGemstoneAdviceText(params: {
  lang: SupportedLang;
  moonSign: string;
  ascendant: string;
  rulingPlanet: string;
  gemstoneEn: string;
  gemstoneMr: string;
}): string {
  const { lang, moonSign, ascendant, rulingPlanet, gemstoneEn, gemstoneMr } = params;
  const rashiLocal = localizeRashiName(moonSign, lang);
  const lagnaLocal = localizeRashiName(ascendant, lang);
  const planetLocal = localizePlanetName(rulingPlanet, lang);
  if (lang === 'mr') {
    return `तुमच्या कुंडलीतील चंद्र राशी (${rashiLocal}) आणि लग्न (${lagnaLocal}) नुसार स्वामी ग्रह ${planetLocal} आहे. पारंपारिक वैदिक शास्त्रानुसार ${gemstoneMr} (${gemstoneEn}) हे रत्न तुमच्या कुंडलीशी सुसंगत सुचवले जाते.`;
  }
  if (lang === 'hi') {
    return `आपकी कुंडली की चंद्र राशि (${rashiLocal}) और लग्न (${lagnaLocal}) के अनुसार स्वामी ग्रह ${planetLocal} है। पारंपरिक वैदिक ज्योतिष के अनुसार ${gemstoneEn} धारण करने का सुझाव दिया जाता है।`;
  }
  if (lang === 'gu') {
    return `તમારી કુંડળીની ચંદ્ર રાશિ (${rashiLocal}) અને લગ્ન (${lagnaLocal}) મુજબ સ્વામી ગ્રહ ${planetLocal} છે. પરંપરાગત વૈદિક જ્યોતિષ મુજબ ${gemstoneEn} ની ભલામણ કરવામાં આવે છે.`;
  }
  return `Based on your Janam Kundali Moon Rashi (${moonSign}) and ${ascendant} Lagna, your chart is ruled by ${rulingPlanet}. Traditionally, ${gemstoneEn} is associated with strengthening ${rulingPlanet}.`;
}
