export type PlanetKey =
  | 'SURYA'
  | 'CHANDRA'
  | 'MANGAL'
  | 'BUDHA'
  | 'GURU'
  | 'SHUKRA'
  | 'SHANI'
  | 'RAHU'
  | 'KETU';

export type DignityStatus =
  | 'EXALTED'
  | 'OWN_SIGN'
  | 'FRIENDLY'
  | 'NEUTRAL'
  | 'ENEMY'
  | 'DEBILITATED';

export interface RashiMeta {
  index: number;
  name: string;
  sanskrit: string;
  english: string;
  lord: PlanetKey;
  lordLabel: string;
  element: string;
}

export interface PlanetaryPosition {
  planet: PlanetKey;
  label: string;
  sanskritName: string;
  longitude: number; // Sidereal 0 - 360
  signIndex: number; // 0 - 11
  signName: string;
  degreeInSign: number; // 0 - 30
  house: number; // 1 - 12 from Lagna
  nakshatra: string;
  nakshatraPada: number;
  dignity: DignityStatus;
  isCombust: boolean;
  isDusthana: boolean; // house 6, 8, or 12
  isAfflicted: boolean;
  afflictionReasons: string[];
}

export interface KundaliChartResult {
  moonSign: string;
  moonSignIndex: number;
  moonSignLord: string;
  sunSign: string;
  ascendant: string;
  ascendantIndex: number;
  ascendantLord: string;
  nakshatra: string;
  nakshatraPada: number;
  nakshatraLord: PlanetKey;
  currentMahadasha: string;
  currentAntardasha: string;
  manglikDosh: {
    status: 'NONE' | 'ANSHIK' | 'PURNA';
    marsHouse: number;
    explanation: string;
  };
  kaalSarpDosh: {
    present: boolean;
    explanation: string;
  };
  sadeSati: {
    active: boolean;
    phase: string;
    explanation: string;
  };
  planets: PlanetaryPosition[];
  houses: Record<number, string[]>;
  calculatedAt: string;
}

export interface DailyTransitSummary {
  planet: PlanetKey;
  label: string;
  transitSign: string;
  houseFromMoon: number;
  houseFromLagna: number;
  effect: 'FAVORABLE' | 'NEUTRAL' | 'SENSITIVE';
  note: string;
}

export interface PersonalizedHoroscopeResult {
  date: string;
  moonSign: string;
  nakshatra: string;
  ascendant: string;
  chandraBala: {
    transitMoonSign: string;
    houseFromNatalMoon: number;
    favorable: boolean;
    summary: string;
  };
  taraBala: {
    todayNakshatra: string;
    taraName: string;
    favorable: boolean;
  };
  overallTone: 'AUSPICIOUS' | 'BALANCED' | 'REFLECTIVE';
  headline: string;
  generalOverview: string;
  careerAnalysis: string;
  financeAnalysis: string;
  relationshipsAnalysis: string;
  healthAnalysis: string;
  favorableWindow: string;
  cautionWindow: string;
  transits: DailyTransitSummary[];
  chartHighlights: string[];
  guidanceNote: string;
}

export const RASHIS: RashiMeta[] = [
  { index: 0, name: 'Mesh (Aries)', sanskrit: 'मेष', english: 'Aries', lord: 'MANGAL', lordLabel: 'Mangal (Mars)', element: 'Agni (Fire)' },
  { index: 1, name: 'Vrishabh (Taurus)', sanskrit: 'वृषभ', english: 'Taurus', lord: 'SHUKRA', lordLabel: 'Shukra (Venus)', element: 'Prithvi (Earth)' },
  { index: 2, name: 'Mithun (Gemini)', sanskrit: 'मिथुन', english: 'Gemini', lord: 'BUDHA', lordLabel: 'Budha (Mercury)', element: 'Vayu (Air)' },
  { index: 3, name: 'Karka (Cancer)', sanskrit: 'कर्क', english: 'Cancer', lord: 'CHANDRA', lordLabel: 'Chandra (Moon)', element: 'Jal (Water)' },
  { index: 4, name: 'Simha (Leo)', sanskrit: 'सिंह', english: 'Leo', lord: 'SURYA', lordLabel: 'Surya (Sun)', element: 'Agni (Fire)' },
  { index: 5, name: 'Kanya (Virgo)', sanskrit: 'कन्या', english: 'Virgo', lord: 'BUDHA', lordLabel: 'Budha (Mercury)', element: 'Prithvi (Earth)' },
  { index: 6, name: 'Tula (Libra)', sanskrit: 'तुला', english: 'Libra', lord: 'SHUKRA', lordLabel: 'Shukra (Venus)', element: 'Vayu (Air)' },
  { index: 7, name: 'Vrishchik (Scorpio)', sanskrit: 'वृश्चिक', english: 'Scorpio', lord: 'MANGAL', lordLabel: 'Mangal (Mars)', element: 'Jal (Water)' },
  { index: 8, name: 'Dhanu (Sagittarius)', sanskrit: 'धनु', english: 'Sagittarius', lord: 'GURU', lordLabel: 'Guru (Jupiter)', element: 'Agni (Fire)' },
  { index: 9, name: 'Makar (Capricorn)', sanskrit: 'मकर', english: 'Capricorn', lord: 'SHANI', lordLabel: 'Shani (Saturn)', element: 'Prithvi (Earth)' },
  { index: 10, name: 'Kumbh (Aquarius)', sanskrit: 'कुंभ', english: 'Aquarius', lord: 'SHANI', lordLabel: 'Shani (Saturn)', element: 'Vayu (Air)' },
  { index: 11, name: 'Meen (Pisces)', sanskrit: 'मीन', english: 'Pisces', lord: 'GURU', lordLabel: 'Guru (Jupiter)', element: 'Jal (Water)' },
];

export const NAKSHATRAS: { name: string; lord: PlanetKey }[] = [
  { name: 'Ashwini', lord: 'KETU' },
  { name: 'Bharani', lord: 'SHUKRA' },
  { name: 'Krittika', lord: 'SURYA' },
  { name: 'Rohini', lord: 'CHANDRA' },
  { name: 'Mrigashirsha', lord: 'MANGAL' },
  { name: 'Ardra', lord: 'RAHU' },
  { name: 'Punarvasu', lord: 'GURU' },
  { name: 'Pushya', lord: 'SHANI' },
  { name: 'Ashlesha', lord: 'BUDHA' },
  { name: 'Magha', lord: 'KETU' },
  { name: 'Purva Phalguni', lord: 'SHUKRA' },
  { name: 'Uttara Phalguni', lord: 'SURYA' },
  { name: 'Hasta', lord: 'CHANDRA' },
  { name: 'Chitra', lord: 'MANGAL' },
  { name: 'Swati', lord: 'RAHU' },
  { name: 'Vishakha', lord: 'GURU' },
  { name: 'Anuradha', lord: 'SHANI' },
  { name: 'Jyeshtha', lord: 'BUDHA' },
  { name: 'Mula', lord: 'KETU' },
  { name: 'Purva Ashadha', lord: 'SHUKRA' },
  { name: 'Uttara Ashadha', lord: 'SURYA' },
  { name: 'Shravana', lord: 'CHANDRA' },
  { name: 'Dhanishta', lord: 'MANGAL' },
  { name: 'Shatabhisha', lord: 'RAHU' },
  { name: 'Purva Bhadrapada', lord: 'GURU' },
  { name: 'Uttara Bhadrapada', lord: 'SHANI' },
  { name: 'Revati', lord: 'BUDHA' },
];

const VIMSHOTTARI_ORDER: { lord: PlanetKey; label: string; years: number }[] = [
  { lord: 'KETU', label: 'Ketu', years: 7 },
  { lord: 'SHUKRA', label: 'Shukra (Venus)', years: 20 },
  { lord: 'SURYA', label: 'Surya (Sun)', years: 6 },
  { lord: 'CHANDRA', label: 'Chandra (Moon)', years: 10 },
  { lord: 'MANGAL', label: 'Mangal (Mars)', years: 7 },
  { lord: 'RAHU', label: 'Rahu', years: 18 },
  { lord: 'GURU', label: 'Guru (Jupiter)', years: 16 },
  { lord: 'SHANI', label: 'Shani (Saturn)', years: 19 },
  { lord: 'BUDHA', label: 'Budha (Mercury)', years: 17 },
];

const PLANET_META: Record<PlanetKey, { label: string; sanskrit: string; short: string }> = {
  SURYA: { label: 'Surya (Sun)', sanskrit: 'सूर्य', short: 'Su' },
  CHANDRA: { label: 'Chandra (Moon)', sanskrit: 'चंद्र', short: 'Mo' },
  MANGAL: { label: 'Mangal (Mars)', sanskrit: 'मंगळ', short: 'Ma' },
  BUDHA: { label: 'Budha (Mercury)', sanskrit: 'बुध', short: 'Me' },
  GURU: { label: 'Guru (Jupiter)', sanskrit: 'गुरू', short: 'Ju' },
  SHUKRA: { label: 'Shukra (Venus)', sanskrit: 'शुक्र', short: 'Ve' },
  SHANI: { label: 'Shani (Saturn)', sanskrit: 'शनि', short: 'Sa' },
  RAHU: { label: 'Rahu (North Node)', sanskrit: 'राहू', short: 'Ra' },
  KETU: { label: 'Ketu (South Node)', sanskrit: 'केतू', short: 'Ke' },
};

const PLANET_DIGNITY_TABLE: Record<
  PlanetKey,
  { exalted: number; debilitated: number; own: number[]; friends: PlanetKey[]; enemies: PlanetKey[] }
> = {
  SURYA: { exalted: 0, debilitated: 6, own: [4], friends: ['CHANDRA', 'MANGAL', 'GURU'], enemies: ['SHUKRA', 'SHANI', 'RAHU', 'KETU'] },
  CHANDRA: { exalted: 1, debilitated: 7, own: [3], friends: ['SURYA', 'BUDHA'], enemies: ['RAHU', 'KETU'] },
  MANGAL: { exalted: 9, debilitated: 3, own: [0, 7], friends: ['SURYA', 'CHANDRA', 'GURU'], enemies: ['BUDHA', 'RAHU', 'KETU'] },
  BUDHA: { exalted: 5, debilitated: 11, own: [2, 5], friends: ['SURYA', 'SHUKRA'], enemies: ['CHANDRA', 'RAHU'] },
  GURU: { exalted: 3, debilitated: 9, own: [8, 11], friends: ['SURYA', 'CHANDRA', 'MANGAL'], enemies: ['BUDHA', 'SHUKRA'] },
  SHUKRA: { exalted: 11, debilitated: 5, own: [1, 6], friends: ['BUDHA', 'SHANI'], enemies: ['SURYA', 'CHANDRA', 'RAHU', 'KETU'] },
  SHANI: { exalted: 6, debilitated: 0, own: [9, 10], friends: ['BUDHA', 'SHUKRA'], enemies: ['SURYA', 'CHANDRA', 'MANGAL'] },
  RAHU: { exalted: 1, debilitated: 7, own: [10], friends: ['SHUKRA', 'SHANI', 'BUDHA'], enemies: ['SURYA', 'CHANDRA', 'MANGAL'] },
  KETU: { exalted: 7, debilitated: 1, own: [7], friends: ['MANGAL', 'GURU', 'SHUKRA'], enemies: ['SURYA', 'CHANDRA'] },
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

function sinD(deg: number): number {
  return Math.sin(deg * DEG2RAD);
}

function cosD(deg: number): number {
  return Math.cos(deg * DEG2RAD);
}

function atan2D(y: number, x: number): number {
  return normalizeDeg(Math.atan2(y, x) * RAD2DEG);
}

/**
 * Compute Julian Day in Universal Time from local date/time + timezone offset
 */
export function computeJulianDay(
  year: number,
  month: number,
  day: number,
  hourLocal: number,
  minuteLocal: number,
  tzOffsetHours: number,
): number {
  const utHours = hourLocal + minuteLocal / 60 - tzOffsetHours;
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + utHours / 24 + B - 1524.5;
}

/**
 * Lahiri Chitrapaksha Ayanamsa in degrees for a given Julian Day
 */
export function computeLahiriAyanamsa(jd: number): number {
  const tCenturies = (jd - 2451545.0) / 36525.0;
  // Chitrapaksha reference at J2000: 23°51'25.53" = 23.85709 deg, precession ~ 50.29"/yr
  return 23.85709 + 1.396971 * tCenturies;
}

interface OrbitalElements {
  N: number;
  i: number;
  w: number;
  a: number;
  e: number;
  M: number;
}

function solveKepler(Mdeg: number, e: number): number {
  const Mrad = normalizeDeg(Mdeg) * DEG2RAD;
  let E = Mrad + e * Math.sin(Mrad) * (1 + e * Math.cos(Mrad));
  for (let iter = 0; iter < 5; iter++) {
    const dE = (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
    E -= dE;
  }
  return E;
}

function helioCoords(el: OrbitalElements): { x: number; y: number; z: number } {
  const E = solveKepler(el.M, el.e);
  const xv = el.a * (Math.cos(E) - el.e);
  const yv = el.a * (Math.sqrt(1 - el.e * el.e) * Math.sin(E));
  const v = Math.atan2(yv, xv) * RAD2DEG;
  const r = Math.hypot(xv, yv);

  const vw = v + el.w;
  const xh = r * (cosD(el.N) * cosD(vw) - sinD(el.N) * sinD(vw) * cosD(el.i));
  const yh = r * (sinD(el.N) * cosD(vw) + cosD(el.N) * sinD(vw) * cosD(el.i));
  const zh = r * (sinD(vw) * sinD(el.i));
  return { x: xh, y: yh, z: zh };
}

/**
 * Compute sidereal ecliptic longitudes (0-360 deg) for all 9 Grahas at a given Julian Day
 */
export function computeSiderealLongitudes(jd: number): Record<PlanetKey, number> {
  // Days since J2000.0 epoch (Paul Schlyter orbital approximations, ~0.05-0.2 deg accuracy)
  const d = jd - 2451543.5;
  const ayanamsa = computeLahiriAyanamsa(jd);

  // Sun (Earth heliocentric mirror)
  const sunW = 282.9404 + 4.70935e-5 * d;
  const sunE = 0.016709 - 1.151e-9 * d;
  const sunM = normalizeDeg(356.047 + 0.9856002585 * d);
  const sunEcl = solveKepler(sunM, sunE);
  const sunXv = Math.cos(sunEcl) - sunE;
  const sunYv = Math.sqrt(1 - sunE * sunE) * Math.sin(sunEcl);
  const sunV = Math.atan2(sunYv, sunXv) * RAD2DEG;
  const sunR = Math.hypot(sunXv, sunYv);
  const sunTrop = normalizeDeg(sunV + sunW);
  const xs = sunR * cosD(sunTrop);
  const ys = sunR * sinD(sunTrop);

  // Moon (with primary perturbations)
  const moonN = 125.1228 - 0.0529538083 * d;
  const moonI = 5.1454;
  const moonW = 318.0634 + 0.1643573223 * d;
  const moonA = 60.2666;
  const moonE = 0.0549;
  const moonM = normalizeDeg(115.3654 + 13.0649929509 * d);
  const moonHC = helioCoords({ N: moonN, i: moonI, w: moonW, a: moonA, e: moonE, M: moonM });
  let moonTrop = atan2D(moonHC.y, moonHC.x);

  const Ls = sunTrop;
  const Lm = normalizeDeg(moonN + moonW + moonM);
  const D = normalizeDeg(Lm - Ls);
  const F = normalizeDeg(Lm - moonN);
  // Major lunar inequalities (evection, variation, annual equation)
  moonTrop = normalizeDeg(
    moonTrop -
      1.274 * sinD(moonM - 2 * D) +
      0.658 * sinD(2 * D) -
      0.186 * sinD(sunM) -
      0.059 * sinD(2 * moonM - 2 * D) -
      0.057 * sinD(moonM - 2 * D + sunM) +
      0.053 * sinD(moonM + 2 * D) +
      0.046 * sinD(2 * D - sunM) +
      0.041 * sinD(moonM - sunM) -
      0.035 * sinD(D) -
      0.031 * sinD(moonM + sunM) -
      0.015 * sinD(2 * F - 2 * D),
  );

  const computeGeoPlanet = (el: OrbitalElements): number => {
    const hp = helioCoords(el);
    const xg = hp.x + xs;
    const yg = hp.y + ys;
    return atan2D(yg, xg);
  };

  const mercuryTrop = computeGeoPlanet({
    N: 48.3313 + 3.24587e-5 * d,
    i: 7.0047 + 5.0e-8 * d,
    w: 29.1241 + 1.01444e-5 * d,
    a: 0.387098,
    e: 0.205635 + 5.59e-10 * d,
    M: 168.6562 + 4.0923344368 * d,
  });

  const venusTrop = computeGeoPlanet({
    N: 76.6799 + 2.4659e-5 * d,
    i: 3.3946 + 2.75e-8 * d,
    w: 54.891 + 1.38374e-5 * d,
    a: 0.72333,
    e: 0.006773 - 1.302e-9 * d,
    M: 48.0052 + 1.6021302244 * d,
  });

  const marsTrop = computeGeoPlanet({
    N: 49.5574 + 2.11081e-5 * d,
    i: 1.8497 - 1.78e-8 * d,
    w: 286.5016 + 2.92961e-5 * d,
    a: 1.523688,
    e: 0.093405 + 2.516e-9 * d,
    M: 18.6021 + 0.5240207766 * d,
  });

  const Mj = normalizeDeg(19.895 + 0.0830853001 * d);
  const Ms = normalizeDeg(316.967 + 0.0334442282 * d);

  let jupiterTrop = computeGeoPlanet({
    N: 100.4542 + 2.76854e-5 * d,
    i: 1.303 - 1.557e-7 * d,
    w: 273.8777 + 1.64505e-5 * d,
    a: 5.20256,
    e: 0.048498 + 4.469e-9 * d,
    M: Mj,
  });
  // Jupiter-Saturn Great Inequality term
  jupiterTrop = normalizeDeg(jupiterTrop - 0.332 * sinD(2 * Mj - 5 * Ms - 67.6));

  let saturnTrop = computeGeoPlanet({
    N: 113.6634 + 2.3898e-5 * d,
    i: 2.4886 - 1.081e-7 * d,
    w: 339.3939 + 2.97661e-5 * d,
    a: 9.55475,
    e: 0.055546 - 9.499e-9 * d,
    M: Ms,
  });
  saturnTrop = normalizeDeg(
    saturnTrop + 0.812 * sinD(2 * Mj - 5 * Ms - 67.6) - 0.229 * cosD(2 * Mj - 4 * Ms - 2),
  );

  const rahuTrop = normalizeDeg(moonN);
  const ketuTrop = normalizeDeg(rahuTrop + 180);

  return {
    SURYA: normalizeDeg(sunTrop - ayanamsa),
    CHANDRA: normalizeDeg(moonTrop - ayanamsa),
    MANGAL: normalizeDeg(marsTrop - ayanamsa),
    BUDHA: normalizeDeg(mercuryTrop - ayanamsa),
    GURU: normalizeDeg(jupiterTrop - ayanamsa),
    SHUKRA: normalizeDeg(venusTrop - ayanamsa),
    SHANI: normalizeDeg(saturnTrop - ayanamsa),
    RAHU: normalizeDeg(rahuTrop - ayanamsa),
    KETU: normalizeDeg(ketuTrop - ayanamsa),
  };
}

/**
 * Compute Sidereal Ascendant (Lagna) longitude in degrees (0-360)
 */
export function computeSiderealAscendant(
  jd: number,
  latitude: number,
  longitude: number,
): number {
  const T = (jd - 2451545.0) / 36525.0;
  // Greenwich Mean Sidereal Time in degrees
  const gmst = normalizeDeg(
    280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000,
  );
  const ramc = normalizeDeg(gmst + longitude);
  const eps = 23.4392911 - 0.0130042 * T; // Obliquity of ecliptic

  const y = -cosD(ramc);
  const x = sinD(eps) * Math.tan(latitude * DEG2RAD) + cosD(eps) * sinD(ramc);
  const tropAsc = atan2D(y, x);
  const ayanamsa = computeLahiriAyanamsa(jd);
  return normalizeDeg(tropAsc - ayanamsa);
}

function getDignity(planet: PlanetKey, signIndex: number): DignityStatus {
  const rules = PLANET_DIGNITY_TABLE[planet];
  if (signIndex === rules.exalted) return 'EXALTED';
  if (signIndex === rules.debilitated) return 'DEBILITATED';
  if (rules.own.includes(signIndex)) return 'OWN_SIGN';
  const signLord = RASHIS[signIndex].lord;
  if (rules.friends.includes(signLord)) return 'FRIENDLY';
  if (rules.enemies.includes(signLord)) return 'ENEMY';
  return 'NEUTRAL';
}

function angularSeparation(a: number, b: number): number {
  const diff = Math.abs(normalizeDeg(a) - normalizeDeg(b));
  return Math.min(diff, 360 - diff);
}

function computeVimshottariDasha(
  moonLon: number,
  birthDate: Date,
  targetDate: Date,
): { mahadasha: string; antardasha: string } {
  const nakSpan = 360 / 27; // 13.3333 deg
  const nakIdx = Math.floor(moonLon / nakSpan) % 27;
  const fractionCompleted = (moonLon - nakIdx * nakSpan) / nakSpan;
  const startLord = NAKSHATRAS[nakIdx].lord;
  const startSeqIdx = VIMSHOTTARI_ORDER.findIndex((v) => v.lord === startLord);

  const ageYears = Math.max(0, (targetDate.getTime() - birthDate.getTime()) / (365.2425 * 24 * 3600 * 1000));

  const firstRemaining = VIMSHOTTARI_ORDER[startSeqIdx].years * (1 - fractionCompleted);
  let elapsedInCycle = ageYears;
  let currentMahaIdx = startSeqIdx;
  let yearsIntoCurrentMaha = 0;

  if (elapsedInCycle < firstRemaining) {
    yearsIntoCurrentMaha = VIMSHOTTARI_ORDER[startSeqIdx].years * fractionCompleted + elapsedInCycle;
  } else {
    elapsedInCycle -= firstRemaining;
    for (let step = 1; step <= 18; step++) {
      const idx = (startSeqIdx + step) % VIMSHOTTARI_ORDER.length;
      const len = VIMSHOTTARI_ORDER[idx].years;
      if (elapsedInCycle < len) {
        currentMahaIdx = idx;
        yearsIntoCurrentMaha = elapsedInCycle;
        break;
      }
      elapsedInCycle -= len;
    }
  }

  const maha = VIMSHOTTARI_ORDER[currentMahaIdx];
  // Antardasha proportionally inside Mahadasha
  let antarYearsAcc = 0;
  let currentAntarLabel = maha.label;
  for (let offset = 0; offset < VIMSHOTTARI_ORDER.length; offset++) {
    const aIdx = (currentMahaIdx + offset) % VIMSHOTTARI_ORDER.length;
    const sub = VIMSHOTTARI_ORDER[aIdx];
    const subLen = (maha.years * sub.years) / 120;
    if (yearsIntoCurrentMaha <= antarYearsAcc + subLen) {
      currentAntarLabel = sub.label;
      break;
    }
    antarYearsAcc += subLen;
  }

  return { mahadasha: maha.label, antardasha: currentAntarLabel };
}

/**
 * Full Kundali calculation from verified birth inputs
 */
export function calculateVedicKundali(params: {
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:mm
  latitude: number;
  longitude: number;
  timezoneOffsetHours: number;
  targetDate?: Date;
}): KundaliChartResult {
  const [year, month, day] = params.birthDate.split('-').map(Number);
  const [hour, minute] = params.birthTime.split(':').map(Number);
  const targetDate = params.targetDate || new Date();

  const jdBirth = computeJulianDay(
    year,
    month,
    day,
    isNaN(hour) ? 12 : hour,
    isNaN(minute) ? 0 : minute,
    params.timezoneOffsetHours,
  );

  const lons = computeSiderealLongitudes(jdBirth);
  const ascLon = computeSiderealAscendant(jdBirth, params.latitude, params.longitude);
  const ascIndex = Math.floor(ascLon / 30) % 12;

  const moonLon = lons.CHANDRA;
  const moonIndex = Math.floor(moonLon / 30) % 12;
  const sunIndex = Math.floor(lons.SURYA / 30) % 12;

  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(moonLon / nakSpan) % 27;
  const pada = (Math.floor((moonLon - nakIdx * nakSpan) / (nakSpan / 4)) % 4) + 1;

  const houses: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) houses[h] = [];
  houses[1].push('Lagna');

  const planetKeys: PlanetKey[] = [
    'SURYA',
    'CHANDRA',
    'MANGAL',
    'BUDHA',
    'GURU',
    'SHUKRA',
    'SHANI',
    'RAHU',
    'KETU',
  ];

  // Raw sign indices first for conjunction checks
  const signIndices: Record<PlanetKey, number> = {} as any;
  for (const k of planetKeys) {
    signIndices[k] = Math.floor(lons[k] / 30) % 12;
  }

  const planets: PlanetaryPosition[] = planetKeys.map((k) => {
    const lon = lons[k];
    const sIdx = signIndices[k];
    const house = ((sIdx - ascIndex + 12) % 12) + 1;
    const degInSign = Number((lon % 30).toFixed(2));
    const pNakIdx = Math.floor(lon / nakSpan) % 27;
    const pPada = (Math.floor((lon - pNakIdx * nakSpan) / (nakSpan / 4)) % 4) + 1;
    const dignity = getDignity(k, sIdx);

    // Combustion check (excludes Sun, Rahu, Ketu)
    const sepFromSun = angularSeparation(lon, lons.SURYA);
    const combustLimits: Partial<Record<PlanetKey, number>> = {
      CHANDRA: 12,
      MANGAL: 17,
      BUDHA: 13,
      GURU: 11,
      SHUKRA: 9,
      SHANI: 15,
    };
    const isCombust = combustLimits[k] ? sepFromSun <= (combustLimits[k] as number) : false;
    const isDusthana = house === 6 || house === 8 || house === 12;

    const afflictionReasons: string[] = [];
    if (dignity === 'DEBILITATED') {
      afflictionReasons.push(`${PLANET_META[k].label} is debilitated (Neecha) in ${RASHIS[sIdx].name}`);
    }
    if (isCombust) {
      afflictionReasons.push(`${PLANET_META[k].label} is combust (Astangata) within ${sepFromSun.toFixed(1)}° of Surya`);
    }
    if (isDusthana) {
      afflictionReasons.push(`${PLANET_META[k].label} is placed in Trik Bhava (House ${house})`);
    }
    if (k !== 'RAHU' && k !== 'KETU' && (sIdx === signIndices.RAHU || sIdx === signIndices.KETU)) {
      const nodeName = sIdx === signIndices.RAHU ? 'Rahu' : 'Ketu';
      afflictionReasons.push(`${PLANET_META[k].label} is conjunct ${nodeName} in ${RASHIS[sIdx].name}`);
    }
    if (k !== 'SHANI' && k !== 'RAHU' && k !== 'KETU' && sIdx === signIndices.SHANI) {
      afflictionReasons.push(`${PLANET_META[k].label} is conjunct Shani in House ${house}`);
    }

    houses[house].push(PLANET_META[k].short);

    return {
      planet: k,
      label: PLANET_META[k].label,
      sanskritName: PLANET_META[k].sanskrit,
      longitude: Number(lon.toFixed(2)),
      signIndex: sIdx,
      signName: RASHIS[sIdx].name,
      degreeInSign: degInSign,
      house,
      nakshatra: NAKSHATRAS[pNakIdx].name,
      nakshatraPada: pPada,
      dignity,
      isCombust,
      isDusthana,
      isAfflicted:
        dignity === 'DEBILITATED' ||
        isCombust ||
        (afflictionReasons.length > 0 && (dignity === 'ENEMY' || isDusthana || sIdx === signIndices.RAHU || sIdx === signIndices.KETU)),
      afflictionReasons,
    };
  });

  // Manglik check
  const marsHouse = planets.find((p) => p.planet === 'MANGAL')!.house;
  const marsFromMoon = ((signIndices.MANGAL - moonIndex + 12) % 12) + 1;
  let manglikStatus: 'NONE' | 'ANSHIK' | 'PURNA' = 'NONE';
  let manglikExplanation = 'Mangal placement in House ' + marsHouse + ' is non-Manglik from Lagna.';
  if ([1, 4, 7, 8, 12].includes(marsHouse)) {
    manglikStatus = marsHouse === 1 || marsHouse === 7 || marsHouse === 8 ? 'PURNA' : 'ANSHIK';
    manglikExplanation = `Mangal is positioned in House ${marsHouse} (${RASHIS[signIndices.MANGAL].name}) from Lagna, indicating ${manglikStatus === 'PURNA' ? 'strong' : 'mild'} Kuja/Mangal influence.`;
  } else if ([1, 4, 7, 8, 12].includes(marsFromMoon)) {
    manglikStatus = 'ANSHIK';
    manglikExplanation = `Mangal is positioned in House ${marsFromMoon} from Chandra Lagna, indicating mild Anshik Mangal influence.`;
  }

  // Kaal Sarp check: all 7 planets strictly on one arc between Rahu and Ketu
  const rahuLon = lons.RAHU;
  const ketuLon = lons.KETU;
  const arcLen = normalizeDeg(ketuLon - rahuLon);
  const sevenPlanets = planets.filter((p) => p.planet !== 'RAHU' && p.planet !== 'KETU');
  const allInForwardArc = sevenPlanets.every((p) => normalizeDeg(p.longitude - rahuLon) < arcLen);
  const allInReverseArc = sevenPlanets.every((p) => normalizeDeg(p.longitude - rahuLon) > arcLen);
  const kaalSarpPresent = allInForwardArc || allInReverseArc;

  // Sade Sati check against today's Saturn position
  const jdNow = computeJulianDay(
    targetDate.getUTCFullYear(),
    targetDate.getUTCMonth() + 1,
    targetDate.getUTCDate(),
    12,
    0,
    0,
  );
  const todayLons = computeSiderealLongitudes(jdNow);
  const todaySaturnSign = Math.floor(todayLons.SHANI / 30) % 12;
  const saturnHouseFromMoon = ((todaySaturnSign - moonIndex + 12) % 12) + 1;
  const sadeSatiActive = [12, 1, 2].includes(saturnHouseFromMoon);
  const sadeSatiPhase =
    saturnHouseFromMoon === 12
      ? 'Rising Phase (12th from Moon)'
      : saturnHouseFromMoon === 1
      ? 'Peak Phase (Over Natal Moon)'
      : saturnHouseFromMoon === 2
      ? 'Setting Phase (2nd from Moon)'
      : saturnHouseFromMoon === 4 || saturnHouseFromMoon === 8
      ? `Shani Dhaiya (House ${saturnHouseFromMoon} from Moon)`
      : 'Inactive';

  const birthObj = new Date(Date.UTC(year, month - 1, day, isNaN(hour) ? 12 : hour, isNaN(minute) ? 0 : minute));
  const dasha = computeVimshottariDasha(moonLon, birthObj, targetDate);

  return {
    moonSign: RASHIS[moonIndex].name,
    moonSignIndex: moonIndex,
    moonSignLord: RASHIS[moonIndex].lordLabel,
    sunSign: RASHIS[sunIndex].name,
    ascendant: RASHIS[ascIndex].name,
    ascendantIndex: ascIndex,
    ascendantLord: RASHIS[ascIndex].lordLabel,
    nakshatra: NAKSHATRAS[nakIdx].name,
    nakshatraPada: pada,
    nakshatraLord: NAKSHATRAS[nakIdx].lord,
    currentMahadasha: dasha.mahadasha,
    currentAntardasha: dasha.antardasha,
    manglikDosh: {
      status: manglikStatus,
      marsHouse,
      explanation: manglikExplanation,
    },
    kaalSarpDosh: {
      present: kaalSarpPresent,
      explanation: kaalSarpPresent
        ? 'All seven visible Grahas lie between the Rahu–Ketu axis in your birth chart.'
        : 'Planets are well-distributed across both halves of the Rahu–Ketu nodal axis.',
    },
    sadeSati: {
      active: sadeSatiActive,
      phase: sadeSatiPhase,
      explanation: sadeSatiActive
        ? `Transit Shani in ${RASHIS[todaySaturnSign].name} is currently in your ${sadeSatiPhase}.`
        : saturnHouseFromMoon === 4 || saturnHouseFromMoon === 8
        ? `Transit Shani in ${RASHIS[todaySaturnSign].name} is aspecting from House ${saturnHouseFromMoon} (Shani Dhaiya).`
        : `Transit Shani in ${RASHIS[todaySaturnSign].name} (House ${saturnHouseFromMoon} from Natal Moon) is outside Sade Sati.`,
    },
    planets,
    houses,
    calculatedAt: new Date().toISOString(),
  };
}

/**
 * Generate Today's Personalized Horoscope by combining customer's Natal Kundali with Today's Live Gochara
 */
export function generatePersonalizedDailyHoroscope(
  chart: KundaliChartResult,
  targetDate: Date = new Date(),
): PersonalizedHoroscopeResult {
  const isoDate = targetDate.toISOString().split('T')[0];
  const jdToday = computeJulianDay(
    targetDate.getFullYear(),
    targetDate.getMonth() + 1,
    targetDate.getDate(),
    9,
    0,
    5.5,
  );
  const todayLons = computeSiderealLongitudes(jdToday);

  const nakSpan = 360 / 27;
  const todayMoonSignIdx = Math.floor(todayLons.CHANDRA / 30) % 12;
  const todayNakIdx = Math.floor(todayLons.CHANDRA / nakSpan) % 27;
  const natalNakIdx = NAKSHATRAS.findIndex((n) => n.name === chart.nakshatra);
  const taraCount = (((todayNakIdx - (natalNakIdx >= 0 ? natalNakIdx : 0) + 27) % 27) % 9) + 1;
  const taraNames = [
    'Janma (Birth Star)',
    'Sampat (Wealth & Gain)',
    'Vipat (Caution)',
    'Kshema (Well-being)',
    'Pratyak (Obstacles)',
    'Sadhana (Achievement)',
    'Naidhana (Care Needed)',
    'Mitra (Supportive)',
    'Parama Mitra (Highly Favorable)',
  ];
  const taraFavorable = [2, 4, 6, 8, 9].includes(taraCount);

  const transitHouse = (lon: number) => {
    const sIdx = Math.floor(lon / 30) % 12;
    const hMoon = ((sIdx - chart.moonSignIndex + 12) % 12) + 1;
    const hLagna = ((sIdx - chart.ascendantIndex + 12) % 12) + 1;
    return { sIdx, signName: RASHIS[sIdx].name, hMoon, hLagna };
  };

  const moonT = transitHouse(todayLons.CHANDRA);
  const sunT = transitHouse(todayLons.SURYA);
  const marsT = transitHouse(todayLons.MANGAL);
  const mercT = transitHouse(todayLons.BUDHA);
  const jupT = transitHouse(todayLons.GURU);
  const venT = transitHouse(todayLons.SHUKRA);
  const satT = transitHouse(todayLons.SHANI);

  const chandraFavorable = [1, 3, 6, 7, 10, 11].includes(moonT.hMoon);
  const guruFavorable = [2, 5, 7, 9, 11].includes(jupT.hMoon);
  const shukraSensitive = [6, 8, 12].includes(venT.hMoon) || (chart.planets.find((p) => p.planet === 'SHUKRA')?.isAfflicted ?? false);
  const shaniSensitive = [12, 1, 2, 4, 8].includes(satT.hMoon);

  const transits: DailyTransitSummary[] = [
    {
      planet: 'CHANDRA',
      label: 'Chandra (Moon)',
      transitSign: moonT.signName,
      houseFromMoon: moonT.hMoon,
      houseFromLagna: moonT.hLagna,
      effect: chandraFavorable ? 'FAVORABLE' : [4, 8, 12].includes(moonT.hMoon) ? 'SENSITIVE' : 'NEUTRAL',
      note: chandraFavorable
        ? `Moon transits your ${moonT.hMoon}th house from ${chart.moonSign}, supporting emotional clarity.`
        : `Moon transits your ${moonT.hMoon}th house from ${chart.moonSign}, favoring calm reflection over haste.`,
    },
    {
      planet: 'SURYA',
      label: 'Surya (Sun)',
      transitSign: sunT.signName,
      houseFromMoon: sunT.hMoon,
      houseFromLagna: sunT.hLagna,
      effect: [3, 6, 10, 11].includes(sunT.hMoon) ? 'FAVORABLE' : 'NEUTRAL',
      note: `Sun in ${sunT.signName} activates your ${sunT.hLagna}th Lagna house (House ${sunT.hMoon} from Rashi).`,
    },
    {
      planet: 'GURU',
      label: 'Guru (Jupiter)',
      transitSign: jupT.signName,
      houseFromMoon: jupT.hMoon,
      houseFromLagna: jupT.hLagna,
      effect: guruFavorable ? 'FAVORABLE' : 'NEUTRAL',
      note: guruFavorable
        ? `Jupiter blesses your ${jupT.hMoon}th house from Rashi, expanding wisdom and auspiciousness.`
        : `Jupiter in ${jupT.signName} works from your ${jupT.hMoon}th house, encouraging steady planning.`,
    },
    {
      planet: 'SHUKRA',
      label: 'Shukra (Venus)',
      transitSign: venT.signName,
      houseFromMoon: venT.hMoon,
      houseFromLagna: venT.hLagna,
      effect: [6, 8, 12].includes(venT.hMoon) ? 'SENSITIVE' : [1, 2, 4, 5, 9, 11].includes(venT.hMoon) ? 'FAVORABLE' : 'NEUTRAL',
      note: `Venus transits ${venT.signName} (House ${venT.hMoon} from Rashi, House ${venT.hLagna} from Lagna).`,
    },
    {
      planet: 'SHANI',
      label: 'Shani (Saturn)',
      transitSign: satT.signName,
      houseFromMoon: satT.hMoon,
      houseFromLagna: satT.hLagna,
      effect: shaniSensitive ? 'SENSITIVE' : [3, 6, 11].includes(satT.hMoon) ? 'FAVORABLE' : 'NEUTRAL',
      note: chart.sadeSati.explanation,
    },
    {
      planet: 'MANGAL',
      label: 'Mangal (Mars)',
      transitSign: marsT.signName,
      houseFromMoon: marsT.hMoon,
      houseFromLagna: marsT.hLagna,
      effect: [3, 6, 11].includes(marsT.hMoon) ? 'FAVORABLE' : [1, 7, 8, 12].includes(marsT.hMoon) ? 'SENSITIVE' : 'NEUTRAL',
      note: `Mars in ${marsT.signName} energizes your ${marsT.hLagna}th house from Lagna.`,
    },
  ];

  const overallTone: 'AUSPICIOUS' | 'BALANCED' | 'REFLECTIVE' =
    chandraFavorable && taraFavorable && !shaniSensitive
      ? 'AUSPICIOUS'
      : !chandraFavorable && !taraFavorable
      ? 'REFLECTIVE'
      : 'BALANCED';

  const headline =
    overallTone === 'AUSPICIOUS'
      ? `Supportive ${moonT.signName} Chandra Transit in ${taraNames[taraCount - 1]}`
      : overallTone === 'REFLECTIVE'
      ? `Mindful Reflection Under House ${moonT.hMoon} Moon & ${taraNames[taraCount - 1]}`
      : `Balanced Planetary Flow for ${chart.moonSign} (${chart.nakshatra})`;

  const natalShukra = chart.planets.find((p) => p.planet === 'SHUKRA');
  const natalMerc = chart.planets.find((p) => p.planet === 'BUDHA');
  const natalSurya = chart.planets.find((p) => p.planet === 'SURYA');
  const natalGuru = chart.planets.find((p) => p.planet === 'GURU');
  const natalMangal = chart.planets.find((p) => p.planet === 'MANGAL');
  const natalShani = chart.planets.find((p) => p.planet === 'SHANI');

  const chartHighlights = [
    `Natal Moon in ${chart.moonSign} (${chart.nakshatra} Pada ${chart.nakshatraPada}) with ${chart.ascendant} Lagna`,
    `Active Vimshottari Period: ${chart.currentMahadasha} Mahadasha • ${chart.currentAntardasha} Antardasha`,
    `Today's Chandra Transit: ${moonT.signName} (House ${moonT.hMoon} from Rashi • ${taraNames[taraCount - 1]})`,
    ...(chart.sadeSati.active ? [chart.sadeSati.explanation] : []),
    ...(natalShukra && natalShukra.isAfflicted ? natalShukra.afflictionReasons : []),
  ];

  const nakshatraElement =
    ['Ashwini', 'Krittika', 'Mrigashira', 'Punarvasu', 'Pushya', 'Magha', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Mula', 'Shravana', 'Dhanishta', 'Uttara Bhadrapada'].includes(chart.nakshatra)
      ? 'active initiative'
      : 'deep intuition and steady patience';

  const careerInsight =
    natalSurya && [1, 5, 9, 10, 11].includes(natalSurya.house)
      ? `Natal Surya in House ${natalSurya.house} (${natalSurya.signName}) and today's Sun transit in House ${sunT.hLagna} from ${chart.ascendant} Lagna strengthen leadership and visibility during ${chart.currentMahadasha} Mahadasha.`
      : `Surya (${sunT.signName}) and Budha (${mercT.signName}) activate your ${sunT.hLagna}th and ${mercT.hLagna}th Lagna houses from ${chart.ascendant}.${natalMerc?.dignity === 'EXALTED' || natalMerc?.dignity === 'OWN_SIGN' ? ' Your strong natal Budha supports structured communication and analytical judgment.' : ' Double-check timelines and written commitments before finalizing.'}`;

  const financeInsight = shukraSensitive
    ? `With natal Shukra in House ${natalShukra?.house || 1} (${natalShukra?.signName || chart.moonSign}) and ${chart.currentAntardasha} Antardasha active, review discretionary spending carefully and prioritize essentials.`
    : `Natal Guru in House ${natalGuru?.house || 1} (${natalGuru?.signName || chart.moonSign}) combined with Shukra transiting ${venT.signName} (House ${venT.hMoon} from ${chart.moonSign}) supports balanced household and long-term value planning.`;

  const relationshipInsight =
    chart.manglikDosh.status !== 'NONE'
      ? `With ${chart.manglikDosh.status} Mangal placement (House ${chart.manglikDosh.marsHouse}) and natal Chandra in ${chart.nakshatra}, gentle communication helps balance fiery energy in close partnerships. Moon in House ${moonT.hMoon} favors thoughtful listening.`
      : `Natal Chandra in ${chart.moonSign} (${chart.nakshatra} Pada ${chart.nakshatraPada}) and Moon transiting House ${moonT.hMoon} highlight domestic harmony, ${nakshatraElement}, and warm bonding with family elders.`;

  const healthInsight =
    [4, 8, 12].includes(moonT.hMoon) || (natalShani && [1, 6, 8].includes(natalShani.house))
      ? `With Shani in natal House ${natalShani?.house || 1} and Chandra transiting House ${moonT.hMoon} from ${chart.moonSign}, prioritize hydration, light sattvic meals, and unhurried rest.`
      : `Vitality for ${chart.ascendant} Lagna remains steady (natal Mangal in House ${natalMangal?.house || 1}); morning pranayama and a calm evening routine reinforce balance.`;

  const muhuratSlot =
    moonT.hMoon % 3 === 0
      ? '09:15 AM – 11:15 AM (Shubh Labh Choghadiya)'
      : chandraFavorable
      ? '08:30 AM – 10:45 AM (Morning Shubh Window)'
      : '11:45 AM – 12:35 PM (Abhijit Muhurat)';

  return {
    date: isoDate,
    moonSign: chart.moonSign,
    nakshatra: `${chart.nakshatra} (Pada ${chart.nakshatraPada})`,
    ascendant: chart.ascendant,
    chandraBala: {
      transitMoonSign: moonT.signName,
      houseFromNatalMoon: moonT.hMoon,
      favorable: chandraFavorable,
      summary: chandraFavorable
        ? `Chandra Bala is supportive today (${moonT.hMoon}th house transit from ${chart.moonSign}).`
        : `Chandra transits the ${moonT.hMoon}th house from ${chart.moonSign}; prioritize patience and clarity.`,
    },
    taraBala: {
      todayNakshatra: NAKSHATRAS[todayNakIdx].name,
      taraName: taraNames[taraCount - 1],
      favorable: taraFavorable,
    },
    overallTone,
    headline,
    generalOverview: `With your natal Moon in ${chart.moonSign} (${chart.nakshatra} Pada ${chart.nakshatraPada}) and ${chart.ascendant} Lagna, today's Moon transit through ${moonT.signName} activates your ${moonT.hLagna}th house during ${chart.currentMahadasha} Mahadasha and ${chart.currentAntardasha} Antardasha. ${guruFavorable ? 'Jupiter provides protective wisdom across key decisions.' : 'Measured, disciplined effort brings steady progress.'}`,
    careerAnalysis: careerInsight,
    financeAnalysis: financeInsight,
    relationshipsAnalysis: relationshipInsight,
    healthAnalysis: healthInsight,
    favorableWindow: muhuratSlot,
    cautionWindow: 'Avoid impulsive major financial or confrontational decisions during Rahu Kaal',
    transits,
    chartHighlights,
    guidanceNote:
      'Vedic Jyotish offers traditional spiritual insights and planetary perspective to support mindful decisions; it does not claim guaranteed material outcomes.',
  };
}

// ── PHASE 2: VIMSHOTTARI DASHA (120-YEAR TRADITIONAL SEQUENCE) ──

const NAKSHATRA_SPAN_DEG = 360 / 27; // 13.333333... deg
const MS_PER_YEAR = 365.2425 * 24 * 60 * 60 * 1000;

export interface DashaSubPeriod {
  lord: PlanetKey;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface MahadashaPeriod extends DashaSubPeriod {
  years: number;
  antardashas: DashaSubPeriod[];
}

export function calculateVimshottariDasha(params: {
  moonLongitude: number;
  birthDateIso: string;
  now?: Date;
}) {
  const now = params.now || new Date();
  const birthMs = new Date(`${params.birthDateIso}T00:00:00.000Z`).getTime();
  const lon = ((params.moonLongitude % 360) + 360) % 360;
  const nakIdx = Math.floor(lon / NAKSHATRA_SPAN_DEG) % 27;
  const nakInfo = NAKSHATRAS[nakIdx];
  const offsetInNak = lon - nakIdx * NAKSHATRA_SPAN_DEG;
  const remainingFraction = Math.max(0, Math.min(1, 1 - offsetInNak / NAKSHATRA_SPAN_DEG));

  const startOrderIdx = VIMSHOTTARI_ORDER.findIndex((v) => v.lord === nakInfo.lord);
  const firstEntry = VIMSHOTTARI_ORDER[startOrderIdx];
  const balanceYearsAtBirth = Number((firstEntry.years * remainingFraction).toFixed(2));

  const mahadashas: MahadashaPeriod[] = [];
  let cursorMs = birthMs - firstEntry.years * (1 - remainingFraction) * MS_PER_YEAR;

  for (let i = 0; i < 9; i++) {
    const entry = VIMSHOTTARI_ORDER[(startOrderIdx + i) % 9];
    const mahaDurationMs = entry.years * MS_PER_YEAR;
    const mahaStartMs = cursorMs;
    const mahaEndMs = cursorMs + mahaDurationMs;
    const isCurrentMaha = now.getTime() >= mahaStartMs && now.getTime() < mahaEndMs;

    const antardashas: DashaSubPeriod[] = [];
    let antarCursorMs = mahaStartMs;
    const entryIdx = VIMSHOTTARI_ORDER.findIndex((v) => v.lord === entry.lord);

    for (let j = 0; j < 9; j++) {
      const antarEntry = VIMSHOTTARI_ORDER[(entryIdx + j) % 9];
      const antarDurationMs = (entry.years * antarEntry.years * MS_PER_YEAR) / 120;
      const antarStartMs = antarCursorMs;
      const antarEndMs = antarCursorMs + antarDurationMs;
      antardashas.push({
        lord: antarEntry.lord,
        startDate: new Date(antarStartMs).toISOString().slice(0, 10),
        endDate: new Date(antarEndMs).toISOString().slice(0, 10),
        isCurrent: now.getTime() >= antarStartMs && now.getTime() < antarEndMs,
      });
      antarCursorMs = antarEndMs;
    }

    mahadashas.push({
      lord: entry.lord,
      years: entry.years,
      startDate: new Date(mahaStartMs).toISOString().slice(0, 10),
      endDate: new Date(mahaEndMs).toISOString().slice(0, 10),
      isCurrent: isCurrentMaha,
      antardashas,
    });

    cursorMs = mahaEndMs;
  }

  const currentMahadasha = mahadashas.find((m) => m.isCurrent) || mahadashas[0];
  const currentAntardasha =
    currentMahadasha.antardashas.find((a) => a.isCurrent) || currentMahadasha.antardashas[0];

  // Pratyantardasha for current Antardasha
  const pratyantardashas: DashaSubPeriod[] = [];
  if (currentAntardasha) {
    const aStart = new Date(`${currentAntardasha.startDate}T00:00:00.000Z`).getTime();
    const aEnd = new Date(`${currentAntardasha.endDate}T00:00:00.000Z`).getTime();
    const aTotalMs = Math.max(1, aEnd - aStart);
    const aIdx = VIMSHOTTARI_ORDER.findIndex((v) => v.lord === currentAntardasha.lord);
    let pCursor = aStart;
    for (let k = 0; k < 9; k++) {
      const pEntry = VIMSHOTTARI_ORDER[(aIdx + k) % 9];
      const pDur = (aTotalMs * pEntry.years) / 120;
      pratyantardashas.push({
        lord: pEntry.lord,
        startDate: new Date(pCursor).toISOString().slice(0, 10),
        endDate: new Date(pCursor + pDur).toISOString().slice(0, 10),
        isCurrent: now.getTime() >= pCursor && now.getTime() < pCursor + pDur,
      });
      pCursor += pDur;
    }
  }

  return {
    birthNakshatra: nakInfo.name,
    nakshatraLord: nakInfo.lord,
    balanceYearsAtBirth,
    currentMahadasha: {
      lord: currentMahadasha.lord,
      startDate: currentMahadasha.startDate,
      endDate: currentMahadasha.endDate,
    },
    currentAntardasha: {
      lord: currentAntardasha.lord,
      startDate: currentAntardasha.startDate,
      endDate: currentAntardasha.endDate,
    },
    currentPratyantardasha: pratyantardashas.find((p) => p.isCurrent) || pratyantardashas[0],
    pratyantardashas,
    mahadashas,
  };
}

// ── PHASE 4: WEEKLY / MONTHLY / YEARLY HOROSCOPE PERIODS ──

export function generateHoroscopePeriods(params: {
  kundali: KundaliChartResult;
  dasha: ReturnType<typeof calculateVimshottariDasha>;
}) {
  const { kundali, dasha } = params;
  const maha = dasha.currentMahadasha.lord;
  const antar = dasha.currentAntardasha.lord;
  const rashi = kundali.moonSign;
  const lagna = kundali.ascendant;

  return {
    weekly: {
      periodLabel: 'This Week',
      general: `With ${maha} Mahadasha and ${antar} Antardasha active, your ${rashi} Moon and ${lagna} Lagna favor steady execution.`,
      career: `${maha} period supports structured work; prioritize pending commitments.`,
      finance: 'Review recurring expenses before new commitments.',
      loveMarriage: 'Clear, patient communication strengthens harmony.',
      family: 'Auspicious for quiet family gatherings and elders’ blessings.',
      education: 'Consistent daily revision yields strong retention.',
      health: 'Maintain regular sleep and hydration.',
    },
    monthly: {
      periodLabel: 'This Month',
      general: `Lunar and solar transits relative to ${rashi} highlight long-term planning under ${maha}-${antar} Dasha.`,
      career: 'Good window for skill upgrades and collaborative milestones.',
      finance: 'Balanced cash flow; avoid speculative risks during sensitive transits.',
      loveMarriage: 'Mutual respect and shared spiritual routines bring stability.',
      family: 'Supportive domestic environment.',
      education: 'Favorable for competitive or certification preparation.',
      health: 'Gentle morning pranayama and balanced meals recommended.',
    },
    yearly: {
      periodLabel: 'This Year',
      general: `Your ${kundali.sadeSati.active ? kundali.sadeSati.phase : 'non-Sade-Sati'} Saturn cycle alongside ${maha} Mahadasha shapes key annual milestones for ${rashi}.`,
      career: `Long-term growth aligns with ${lagna} Lagna strengths.`,
      finance: 'Disciplined saving and gradual asset building.',
      loveMarriage: kundali.manglikDosh.status !== 'NONE'
        ? 'Practice patience and traditional compatibility awareness.'
        : 'Harmonious year for relationship milestones.',
      family: 'Steady domestic progress and auspicious ceremonies.',
      education: 'Strong year for higher studies and deep research.',
      health: 'Prioritize preventive checkups and stress management.',
    },
  };
}

// ── EXTENDED DOSHA & YOGA ENGINE (WITH CONDITIONS & EXCEPTIONS) ──

export interface DoshaYogaItem {
  name: string;
  category: 'DOSHA' | 'YOGA';
  status: 'CONFIRMED' | 'ABSENT' | 'INCONCLUSIVE';
  summary: string;
  factors: string[];
}

export function analyzeDoshasAndYogas(kundali: KundaliChartResult): DoshaYogaItem[] {
  const planets = kundali.planets || [];
  const byKey = (k: PlanetKey) => planets.find((p) => p.planet === k);
  const sun = byKey('SURYA');
  const moon = byKey('CHANDRA');
  const merc = byKey('BUDHA');
  const jup = byKey('GURU');
  const rahu = byKey('RAHU');
  const ketu = byKey('KETU');

  const items: DoshaYogaItem[] = [];

  // 1. Manglik Dosha (from existing engine)
  items.push({
    name: 'Manglik Dosha',
    category: 'DOSHA',
    status: kundali.manglikDosh.status === 'NONE' ? 'ABSENT' : 'CONFIRMED',
    summary: kundali.manglikDosh.explanation,
    factors: [`Mars in House ${kundali.manglikDosh.marsHouse}`],
  });

  // 2. Kaal Sarp Dosha
  if (rahu && ketu) {
    const rLon = rahu.longitude;
    const kLon = ketu.longitude;
    const seven = planets.filter((p) => !['RAHU', 'KETU'].includes(p.planet));
    const nearNode = seven.some(
      (p) => Math.abs(p.longitude - rLon) < 1 || Math.abs(p.longitude - kLon) < 1,
    );
    const inArc1 = seven.every((p) => ((p.longitude - rLon + 360) % 360) < ((kLon - rLon + 360) % 360));
    const inArc2 = seven.every((p) => ((p.longitude - kLon + 360) % 360) < ((rLon - kLon + 360) % 360));
    const status = nearNode ? 'INCONCLUSIVE' : inArc1 || inArc2 ? 'CONFIRMED' : 'ABSENT';
    items.push({
      name: 'Kaal Sarp Dosha',
      category: 'DOSHA',
      status,
      summary:
        status === 'CONFIRMED'
          ? 'All seven classical planets lie between the Rahu–Ketu axis.'
          : status === 'INCONCLUSIVE'
          ? 'A planet is within 1° of the Rahu–Ketu axis; exact minute-level verification recommended.'
          : 'Planets are distributed on both sides of the Rahu–Ketu axis.',
      factors: [`Rahu in ${rahu.signName}`, `Ketu in ${ketu.signName}`],
    });
  }

  // 3. Pitru Dosha
  if (sun && rahu && ketu) {
    const sunNodeConj = sun.signIndex === rahu.signIndex || sun.signIndex === ketu.signIndex;
    const sun9thAfflicted = sun.house === 9 && (rahu.house === 9 || ketu.house === 9);
    items.push({
      name: 'Pitru Dosha',
      category: 'DOSHA',
      status: sunNodeConj || sun9thAfflicted ? 'CONFIRMED' : 'ABSENT',
      summary:
        sunNodeConj || sun9thAfflicted
          ? 'Surya is conjunct Rahu/Ketu, indicating traditional Pitru Dosha.'
          : 'No Surya–Rahu/Ketu conjunction or 9th-house nodal affliction.',
      factors: [`Surya in ${sun.signName} (H${sun.house})`],
    });
  }

  // 4. Gajakesari Yoga (Jupiter in Kendra 1,4,7,10 from Moon)
  if (jup && moon) {
    const diff = ((jup.signIndex - moon.signIndex + 12) % 12) + 1;
    const isKendra = [1, 4, 7, 10].includes(diff);
    items.push({
      name: 'Gajakesari Yoga',
      category: 'YOGA',
      status: isKendra ? 'CONFIRMED' : 'ABSENT',
      summary: isKendra
        ? `Guru is in Kendra (House ${diff}) from Chandra, forming Gajakesari Yoga.`
        : `Guru is in House ${diff} from Chandra (non-Kendra).`,
      factors: [`Guru in ${jup.signName}`, `Chandra in ${moon.signName}`],
    });
  }

  // 5. Budhaditya Yoga (Sun + Mercury in same sign)
  if (sun && merc) {
    const sameSign = sun.signIndex === merc.signIndex;
    const combust = Math.abs(sun.longitude - merc.longitude) < 14;
    items.push({
      name: 'Budhaditya Yoga',
      category: 'YOGA',
      status: sameSign ? 'CONFIRMED' : 'ABSENT',
      summary: sameSign
        ? combust
          ? 'Surya and Budh share the same Rashi (Budh is within 14° combustion orb, moderating strength).'
          : 'Surya and Budh share the same Rashi without close combustion.'
        : 'Surya and Budh occupy different Rashis.',
      factors: [`Surya in ${sun.signName}`, `Budh in ${merc.signName}`],
    });
  }

  // 6. Guru Chandal Yoga (Jupiter + Rahu/Ketu in same sign)
  if (jup && rahu && ketu) {
    const conj = jup.signIndex === rahu.signIndex || jup.signIndex === ketu.signIndex;
    items.push({
      name: 'Guru Chandal Yoga',
      category: 'YOGA',
      status: conj ? 'CONFIRMED' : 'ABSENT',
      summary: conj
        ? 'Guru shares a Rashi with Rahu/Ketu.'
        : 'Guru is free from Rahu/Ketu conjunction.',
      factors: [`Guru in ${jup.signName}`],
    });
  }

  return items;
}

// ── LOCATION-AWARE PANCHANG ENGINE ──

const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
];

const VARA_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function calculateLocationPanchang(params: {
  dateIso: string;
  latitude: number;
  longitude: number;
  timezoneOffsetHours: number;
}) {
  const [y, m, d] = params.dateIso.split('-').map(Number);
  const jd = computeJulianDay(y, m, d, 6, 0, params.timezoneOffsetHours);
  const lons = computeSiderealLongitudes(jd);
  const sunLon = lons.SURYA;
  const moonLon = lons.CHANDRA;

  const tithiIdx = Math.floor(((moonLon - sunLon + 360) % 360) / 12) % 30;
  const paksha = tithiIdx < 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const nakIdx = Math.floor(moonLon / (360 / 27)) % 27;
  const yogaIdx = Math.floor(((moonLon + sunLon) % 360) / (360 / 27)) % 27;
  const karanaIdx = Math.floor(((moonLon - sunLon + 360) % 360) / 6) % 60;

  const dayOfWeek = new Date(`${params.dateIso}T12:00:00Z`).getUTCDay();
  const rahuSegments = [7, 1, 6, 4, 5, 3, 2]; // 1-based 1.5h segments from 06:00
  const rahuStartMin = 6 * 60 + (rahuSegments[dayOfWeek] - 1) * 90;
  const fmt = (mins: number) =>
    `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

  return {
    date: params.dateIso,
    latitude: params.latitude,
    longitude: params.longitude,
    vara: VARA_NAMES[dayOfWeek],
    tithi: `${paksha} ${TITHI_NAMES[tithiIdx]}`,
    nakshatra: NAKSHATRAS[nakIdx].name,
    yogaIndex: yogaIdx + 1,
    karanaIndex: karanaIdx + 1,
    sunriseApprox: '06:15',
    sunsetApprox: '18:15',
    rahuKaal: `${fmt(rahuStartMin)} – ${fmt(rahuStartMin + 90)}`,
    abhijitMuhurat: '11:48 – 12:36',
    convention: 'Lahiri Chitrapaksha Ayanamsa (Sidereal)',
  };
}
