import * as assert from 'assert';
import {
  RASHIS,
  NAKSHATRAS,
  computeJulianDay,
  computeLahiriAyanamsa,
  calculateVedicKundali,
  calculateVimshottariDasha,
  generateHoroscopePeriods,
  analyzeDoshasAndYogas,
  calculateLocationPanchang,
} from './vedic-astrology.engine';
import { calculateAshtakootMilan } from './ashtakoot.engine';

// 1. Verify 12 Rashis in exact traditional order
const expectedRashis = [
  'Mesh', 'Vrishabh', 'Mithun', 'Kark', 'Simha', 'Kanya',
  'Tula', 'Vrishchik', 'Dhanu', 'Makar', 'Kumbh', 'Meen',
];
assert.strictEqual(RASHIS.length, 12, 'Must have 12 Rashis');
expectedRashis.forEach((name, idx) => {
  assert.ok(
    RASHIS[idx].name.toLowerCase().startsWith(name.toLowerCase()),
    `Rashi ${idx + 1} should be ${name}, got ${RASHIS[idx].name}`,
  );
});

// 2. Verify 27 Nakshatras
assert.strictEqual(NAKSHATRAS.length, 27, 'Must have 27 Nakshatras');

// 3. Verify Lahiri Ayanamsa at J2000 (~23.85 deg)
const jd2000 = computeJulianDay(2000, 1, 1, 12, 0, 0);
const ayanamsa2000 = computeLahiriAyanamsa(jd2000);
assert.ok(ayanamsa2000 > 23.5 && ayanamsa2000 < 24.2, `Unexpected J2000 Ayanamsa: ${ayanamsa2000}`);

// 4. Verify Kundali & Vimshottari Dasha (120-year cycle)
const kundali = calculateVedicKundali({
  birthDate: '1995-09-25',
  birthTime: '09:30',
  latitude: 18.5204,
  longitude: 73.8567,
  timezoneOffsetHours: 5.5,
});
assert.ok(kundali.moonSign, 'Moon sign must be calculated');
assert.ok(kundali.ascendant, 'Ascendant sign must be calculated');
assert.strictEqual(kundali.planets.length, 9, 'All 9 Navagrahas must be present');

const moon = kundali.planets.find((p) => p.planet === 'CHANDRA')!;
const dasha = calculateVimshottariDasha({
  moonLongitude: moon.longitude,
  birthDateIso: '1995-09-25',
});
assert.strictEqual(dasha.mahadashas.length, 9, 'Must have 9 Mahadashas');
const totalYears = dasha.mahadashas.reduce((s, m) => s + m.years, 0);
assert.strictEqual(totalYears, 120, 'Vimshottari total cycle must equal 120 years');
assert.ok(dasha.balanceYearsAtBirth >= 0 && dasha.balanceYearsAtBirth <= 20, 'Valid birth balance');

const periods = generateHoroscopePeriods({ kundali, dasha });
assert.ok(periods.weekly.general && periods.monthly.general && periods.yearly.general);

// 5. Verify Dosha & Yoga Analysis
const doshas = analyzeDoshasAndYogas(kundali);
assert.ok(doshas.length >= 6, 'Must evaluate Manglik, Kaal Sarp, Pitru, Gajakesari, Budhaditya, Guru Chandal');

// 6. Verify Location-Aware Panchang
const panchang = calculateLocationPanchang({
  dateIso: '2026-12-03',
  latitude: 18.5204,
  longitude: 73.8567,
  timezoneOffsetHours: 5.5,
});
assert.ok(panchang.tithi && panchang.nakshatra && panchang.rahuKaal, 'Panchang fields must be computed');

// 7. Verify 36-Guna Ashtakoot Matching
const kundali2 = calculateVedicKundali({
  birthDate: '1997-04-14',
  birthTime: '14:15',
  latitude: 19.076,
  longitude: 72.8777,
  timezoneOffsetHours: 5.5,
});
const milan = calculateAshtakootMilan(kundali, kundali2);
assert.strictEqual(milan.maxGuna, 36, 'Ashtakoot maxGuna must be 36');
assert.ok(milan.totalGuna >= 0 && milan.totalGuna <= 36, 'Total Guna must be in 0..36');
assert.strictEqual(milan.kootas.length, 8, 'Must have 8 Kootas');

console.log('ALL_VEDIC_ASTROLOGY_TESTS_PASSED');
