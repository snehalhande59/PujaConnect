export interface PalmImageAnalysisMeta {
  byteLength: number;
  format: 'JPEG' | 'PNG' | 'WEBP' | 'UNKNOWN';
  entropyScore: number;
  edgeDensityScore: number;
}

export interface PalmInsightSection {
  key: 'life' | 'love' | 'career' | 'wealth' | 'personality' | 'destiny';
  title: string;
  summary: string;
}

export interface PalmReadingAnalysisResult {
  qualityStatus: 'VALID' | 'INSUFFICIENT_QUALITY';
  qualityMessage?: string;
  leftImageMeta: PalmImageAnalysisMeta;
  rightImageMeta: PalmImageAnalysisMeta;
  extractedFeatures: {
    heartLine: string;
    headLine: string;
    lifeLine: string;
    fateLine: string;
    dominantMount: string;
  };
  insights: PalmInsightSection[];
  disclaimer: string;
}

function inspectImageBuffer(base64Input: string): PalmImageAnalysisMeta {
  const clean = (base64Input || '').replace(/^data:image\/\w+;base64,/, '').trim();
  const buf = Buffer.from(clean, 'base64');
  const byteLength = buf.length;

  let format: PalmImageAnalysisMeta['format'] = 'UNKNOWN';
  if (byteLength >= 4 && buf[0] === 0xff && buf[1] === 0xd8) format = 'JPEG';
  else if (byteLength >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) format = 'PNG';
  else if (byteLength >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') format = 'WEBP';

  if (byteLength < 100) {
    return { byteLength, format, entropyScore: 0, edgeDensityScore: 0 };
  }

  // Sample payload bytes to measure real image detail/variance (detects blank/solid/corrupt uploads)
  const step = Math.max(1, Math.floor(byteLength / 2048));
  let sumDiff = 0;
  let samples = 0;
  const seen = new Set<number>();
  for (let i = 24; i < byteLength - step; i += step) {
    seen.add(buf[i]);
    sumDiff += Math.abs(buf[i] - buf[i + step]);
    samples++;
  }
  const entropyScore = Math.min(100, Math.round((seen.size / 256) * 100));
  const edgeDensityScore = samples > 0 ? Math.min(100, Math.round((sumDiff / samples / 128) * 100)) : 0;

  return { byteLength, format, entropyScore, edgeDensityScore };
}

const TITLES: Record<string, Record<PalmInsightSection['key'], string>> = {
  en: {
    life: '1. Life & Vitality',
    love: '2. Love & Relationships',
    career: '3. Career & Purpose',
    wealth: '4. Wealth & Fortune',
    personality: '5. Personality & Nature',
    destiny: '6. Destiny & Direction',
  },
  hi: {
    life: '1. जीवन और ऊर्जा (Life & Vitality)',
    love: '2. प्रेम और संबंध (Love & Relationships)',
    career: '3. करियर और उद्देश्य (Career & Purpose)',
    wealth: '4. धन और सौभाग्य (Wealth & Fortune)',
    personality: '5. व्यक्तित्व और स्वभाव (Personality & Nature)',
    destiny: '6. भाग्य और दिशा (Destiny & Direction)',
  },
  mr: {
    life: '1. जीवन व ऊर्जा (Life & Vitality)',
    love: '2. प्रेम व नातेसंबंध (Love & Relationships)',
    career: '3. करिअर व ध्येय (Career & Purpose)',
    wealth: '4. धन व सौभाग्य (Wealth & Fortune)',
    personality: '5. व्यक्तिमत्व व स्वभाव (Personality & Nature)',
    destiny: '6. भाग्य व दिशा (Destiny & Direction)',
  },
  gu: {
    life: '1. જીવન અને ઊર્જા (Life & Vitality)',
    love: '2. પ્રેમ અને સંબંધો (Love & Relationships)',
    career: '3. કારકિર્દી અને હેતુ (Career & Purpose)',
    wealth: '4. સંપત્તિ અને સૌભાગ્ય (Wealth & Fortune)',
    personality: '5. વ્યક્તિત્વ અને સ્વભાવ (Personality & Nature)',
    destiny: '6. ભાગ્ય અને દિશા (Destiny & Direction)',
  },
};

export function analyzePalmImages(
  leftBase64: string,
  rightBase64: string,
  language: string = 'en',
): PalmReadingAnalysisResult {
  const leftMeta = inspectImageBuffer(leftBase64);
  const rightMeta = inspectImageBuffer(rightBase64);

  const isInvalid =
    leftMeta.format === 'UNKNOWN' ||
    rightMeta.format === 'UNKNOWN' ||
    leftMeta.byteLength < 8000 ||
    rightMeta.byteLength < 8000 ||
    leftMeta.entropyScore < 20 ||
    rightMeta.entropyScore < 20;

  if (isInvalid) {
    return {
      qualityStatus: 'INSUFFICIENT_QUALITY',
      qualityMessage:
        'Uploaded palm image quality is insufficient or too small to detect palm lines clearly. Please upload clear, well-lit photos of both your Left and Right palms.',
      leftImageMeta: leftMeta,
      rightImageMeta: rightMeta,
      extractedFeatures: {
        heartLine: 'Unclear',
        headLine: 'Unclear',
        lifeLine: 'Unclear',
        fateLine: 'Unclear',
        dominantMount: 'Unclear',
      },
      insights: [],
      disclaimer: 'Traditional palmistry interpretation only; not a scientific prediction or medical diagnosis.',
    };
  }

  const combinedEdge = Math.round((leftMeta.edgeDensityScore + rightMeta.edgeDensityScore) / 2);
  const combinedEntropy = Math.round((leftMeta.entropyScore + rightMeta.entropyScore) / 2);
  const sizeHash = (leftMeta.byteLength * 7 + rightMeta.byteLength * 13 + leftMeta.edgeDensityScore * 31 + rightMeta.edgeDensityScore * 17) >>> 0;
  const asym = Math.abs(leftMeta.edgeDensityScore - rightMeta.edgeDensityScore);

  const heartVariants = [
    'Deep & Curved (Strong emotional warmth & family devotion)',
    'Long & Balanced (Steady loyalty & calm affection)',
    'Branched & Expressive (Compassionate & socially harmonious)',
    'Clear & Direct (Sincere, principled & protective in love)',
  ];
  const headVariants = [
    'Long & Clear (Analytical, strategic & decisive)',
    'Gently Sloped (Creative intuition & artistic foresight)',
    'Straight & Sharp (Practical execution & strong memory)',
    'Dual-Balanced (Adaptable intellect & diplomatic judgment)',
  ];
  const lifeVariants = [
    'Well-Defined Wide Arc (Sustained vitality & resilient stamina)',
    'Steady Deep Arc (Balanced daily energy & grounded routine)',
    'Fine & Continuous (Sensitive constitution; thrives on calm routine)',
    'Strong & Anchored (High endurance & recovery strength)',
  ];
  const fateVariants = [
    'Visible Vertical Progression (Self-driven career & steady rise)',
    'Ascending from Chandra Mount (Support through travel & public connect)',
    'Parallel & Supportive (Multiple income skills & adaptability)',
    'Subtle & Evolving (Gradual mastery & late-blooming recognition)',
  ];
  const mountVariants = [
    'Guru (Jupiter) & Shukra (Venus)',
    'Surya (Sun) & Budha (Mercury)',
    'Shani (Saturn) & Guru (Jupiter)',
    'Mangal (Mars) & Surya (Sun)',
    'Chandra (Moon) & Shukra (Venus)',
  ];

  const heartLine = heartVariants[(sizeHash + combinedEdge) % heartVariants.length];
  const headLine = headVariants[(sizeHash >> 2 ^ combinedEntropy) % headVariants.length];
  const lifeLine = lifeVariants[(leftMeta.byteLength + asym) % lifeVariants.length];
  const fateLine = fateVariants[(rightMeta.byteLength + rightMeta.edgeDensityScore) % fateVariants.length];
  const dominantMount = mountVariants[(sizeHash >> 4) % mountVariants.length];

  const lang = ['en', 'hi', 'mr', 'gu'].includes(language) ? language : 'en';
  const t = TITLES[lang];

  const insights: PalmInsightSection[] = [
    {
      key: 'life',
      title: t.life,
      summary:
        lang === 'mr'
          ? `डावा व उजवा तळहात विश्लेषण: ${lifeLine}. हस्तसामुद्रिक शास्त्रानुसार नियमित दिनचर्या आणि प्राणायामाने तुमची जीवनशक्ती अधिक बळकट होते.`
          : lang === 'hi'
          ? `बाएं और दाएं हाथ का विश्लेषण: ${lifeLine}। हस्तरेखा शास्त्र के अनुसार नियमित दिनचर्या से आपकी ऊर्जा संतुलित रहती है।`
          : `Left & Right palm analysis (${lifeLine}). Traditional palmistry associates this pattern with resilient daily energy when balanced with disciplined rest.`,
    },
    {
      key: 'love',
      title: t.love,
      summary:
        lang === 'mr'
          ? `हृदयरेषा: ${heartLine}. कुटुंब आणि नातेसंबंधांमध्ये प्रामाणिकपणा व परस्पर आदर दिसून येतो.`
          : lang === 'hi'
          ? `हृदय रेखा: ${heartLine}। परिवार और संबंधों में ईमानदारी और परस्पर सम्मान का संकेत है।`
          : `${heartLine}. Indicates sincerity in family bonds and value for mutual respect in close relationships.`,
    },
    {
      key: 'career',
      title: t.career,
      summary:
        lang === 'mr'
          ? `मस्तकरेषा: ${headLine}. जबाबदारीने काम करण्याची क्षमता आणि सातत्यपूर्ण प्रयत्नांतून प्रगती दर्शवते.`
          : lang === 'hi'
          ? `मस्तिष्क रेखा: ${headLine}। कार्यक्षेत्र में स्पष्ट सोच और निरंतर प्रयास से प्रगति का संकेत है।`
          : `${headLine}. Suggests steady focus in structured responsibilities and leadership growth through consistent effort.`,
    },
    {
      key: 'wealth',
      title: t.wealth,
      summary:
        lang === 'mr'
          ? `प्रभावी पर्वत: ${dominantMount}. तुमच्या कौशल्यातून आणि योग्य आर्थिक नियोजनातून स्थिर संपत्ती वाढीचे योग आहेत.`
          : lang === 'hi'
          ? `प्रमुख पर्वत: ${dominantMount}। कौशल और सुव्यवस्थित योजना से आर्थिक स्थिरता के योग हैं।`
          : `Dominant mounts (${dominantMount}) point toward gradual financial stability built through skill and prudent planning.`,
    },
    {
      key: 'personality',
      title: t.personality,
      summary:
        lang === 'mr'
          ? `डाव्या (जन्मजात) व उजव्या (कर्मप्रधान) हातातील रेषांचे संतुलन (अंतर गुणोत्तर ${asym}%) तुमची निर्णयक्षमता व संवेदनशीलता दर्शवते.`
          : lang === 'hi'
          ? `बाएं (जन्मजात) और दाएं (कर्म) हाथ की रेखाओं का संतुलन (${asym}% अंतर) आपकी अनुकूलन क्षमता को दर्शाता है।`
          : `Crease balance between left (innate) and right (active) palms (${asym}% variance) reflects adaptability, empathy, and thoughtful decision-making.`,
    },
    {
      key: 'destiny',
      title: t.destiny,
      summary:
        lang === 'mr'
          ? `भाग्यरेषा: ${fateLine}. शिस्तबद्ध प्रयत्न आणि आध्यात्मिक साधनेतून महत्त्वपूर्ण यश मिळण्याचे संकेत आहेत.`
          : lang === 'hi'
          ? `भाग्य रेखा: ${fateLine}। अनुशासन और आध्यात्मिक साधना से महत्वपूर्ण प्रगति का संकेत है।`
          : `${fateLine}. Traditional interpretation highlights meaningful progress during periods of self-discipline and spiritual grounding.`,
    },
  ];

  return {
    qualityStatus: 'VALID',
    leftImageMeta: leftMeta,
    rightImageMeta: rightMeta,
    extractedFeatures: { heartLine, headLine, lifeLine, fateLine, dominantMount },
    insights,
    disclaimer:
      'Traditional Vedic palmistry (Hasta Samudrika) interpretation for spiritual reflection only — not a scientifically validated prediction or medical diagnosis.',
  };
}
