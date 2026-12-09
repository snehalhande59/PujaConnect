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
    const timeout = setTimeout(() => controller.abort(), 7000);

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

export function getLocalizedGemstoneAdviceText(params: {
  lang: SupportedLang;
  moonSign: string;
  ascendant: string;
  rulingPlanet: string;
  gemstoneEn: string;
  gemstoneMr: string;
}): string {
  const { lang, moonSign, ascendant, rulingPlanet, gemstoneEn, gemstoneMr } = params;
  if (lang === 'mr') {
    return `तुमच्या कुंडलीतील चंद्र राशी (${moonSign}) आणि लग्न (${ascendant}) नुसार स्वामी ग्रह ${rulingPlanet} आहे. पारंपारिक वैदिक शास्त्रानुसार ${gemstoneMr} (${gemstoneEn}) हे रत्न तुमच्या कुंडलीशी सुसंगत सुचवले जाते.`;
  }
  if (lang === 'hi') {
    return `आपकी कुंडली की चंद्र राशि (${moonSign}) और लग्न (${ascendant}) के अनुसार स्वामी ग्रह ${rulingPlanet} है। पारंपरिक वैदिक ज्योतिष के अनुसार ${gemstoneEn} धारण करने का सुझाव दिया जाता है।`;
  }
  if (lang === 'gu') {
    return `તમારી કુંડળીની ચંદ્ર રાશિ (${moonSign}) અને લગ્ન (${ascendant}) મુજબ સ્વામી ગ્રહ ${rulingPlanet} છે. પરંપરાગત વૈદિક જ્યોતિષ મુજબ ${gemstoneEn} ની ભલામણ કરવામાં આવે છે.`;
  }
  return `Based on your Janam Kundali Moon Rashi (${moonSign}) and ${ascendant} Lagna, your chart is ruled by ${rulingPlanet}. Traditionally, ${gemstoneEn} is associated with strengthening ${rulingPlanet}.`;
}
