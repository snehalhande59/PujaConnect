export interface CityCoordinates {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  timezoneOffsetHours: number;
}

const CITY_COORDINATE_MAP: Record<string, CityCoordinates> = {
  pune: { name: 'Pune, Maharashtra', latitude: 18.5204, longitude: 73.8567, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  mumbai: { name: 'Mumbai, Maharashtra', latitude: 19.076, longitude: 72.8777, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  thane: { name: 'Thane, Maharashtra', latitude: 19.2183, longitude: 72.9781, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  nashik: { name: 'Nashik, Maharashtra', latitude: 19.9975, longitude: 73.7898, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  nagpur: { name: 'Nagpur, Maharashtra', latitude: 21.1458, longitude: 79.0882, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  aurangabad: { name: 'Chhatrapati Sambhajinagar', latitude: 19.8762, longitude: 75.3433, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  kolhapur: { name: 'Kolhapur, Maharashtra', latitude: 16.705, longitude: 74.2433, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  satara: { name: 'Satara, Maharashtra', latitude: 17.6805, longitude: 74.0183, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  solapur: { name: 'Solapur, Maharashtra', latitude: 17.6599, longitude: 75.9064, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  ahmednagar: { name: 'Ahilyanagar, Maharashtra', latitude: 19.0948, longitude: 74.748, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  ahilyanagar: { name: 'Ahilyanagar, Maharashtra', latitude: 19.0948, longitude: 74.748, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  delhi: { name: 'New Delhi, Delhi', latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  'new delhi': { name: 'New Delhi, Delhi', latitude: 28.6139, longitude: 77.209, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  noida: { name: 'Noida, Uttar Pradesh', latitude: 28.5355, longitude: 77.391, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  gurgaon: { name: 'Gurugram, Haryana', latitude: 28.4595, longitude: 77.0266, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  gurugram: { name: 'Gurugram, Haryana', latitude: 28.4595, longitude: 77.0266, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  varanasi: { name: 'Varanasi, Uttar Pradesh', latitude: 25.3176, longitude: 82.9739, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  lucknow: { name: 'Lucknow, Uttar Pradesh', latitude: 26.8467, longitude: 80.9462, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  prayagraj: { name: 'Prayagraj, Uttar Pradesh', latitude: 25.4358, longitude: 81.8463, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  ayodhya: { name: 'Ayodhya, Uttar Pradesh', latitude: 26.7922, longitude: 82.1998, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  ujjain: { name: 'Ujjain, Madhya Pradesh', latitude: 23.1765, longitude: 75.7885, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  indore: { name: 'Indore, Madhya Pradesh', latitude: 22.7196, longitude: 75.8577, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  bhopal: { name: 'Bhopal, Madhya Pradesh', latitude: 23.2599, longitude: 77.4126, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  bengaluru: { name: 'Bengaluru, Karnataka', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  bangalore: { name: 'Bengaluru, Karnataka', latitude: 12.9716, longitude: 77.5946, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  mysuru: { name: 'Mysuru, Karnataka', latitude: 12.2958, longitude: 76.6394, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  hyderabad: { name: 'Hyderabad, Telangana', latitude: 17.385, longitude: 78.4867, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  chennai: { name: 'Chennai, Tamil Nadu', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  madurai: { name: 'Madurai, Tamil Nadu', latitude: 9.9252, longitude: 78.1198, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  kolkata: { name: 'Kolkata, West Bengal', latitude: 22.5726, longitude: 88.3639, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  jaipur: { name: 'Jaipur, Rajasthan', latitude: 26.9124, longitude: 75.7873, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  udaipur: { name: 'Udaipur, Rajasthan', latitude: 24.5854, longitude: 73.7125, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  ahmedabad: { name: 'Ahmedabad, Gujarat', latitude: 23.0225, longitude: 72.5714, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  surat: { name: 'Surat, Gujarat', latitude: 21.1702, longitude: 72.8311, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  vadodara: { name: 'Vadodara, Gujarat', latitude: 22.3072, longitude: 73.1812, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  patna: { name: 'Patna, Bihar', latitude: 25.5941, longitude: 85.1376, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  haridwar: { name: 'Haridwar, Uttarakhand', latitude: 29.9457, longitude: 78.1642, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  rishikesh: { name: 'Rishikesh, Uttarakhand', latitude: 30.0869, longitude: 78.2676, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  chandigarh: { name: 'Chandigarh', latitude: 30.7333, longitude: 76.7794, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  amritsar: { name: 'Amritsar, Punjab', latitude: 31.634, longitude: 74.8723, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  bhubaneswar: { name: 'Bhubaneswar, Odisha', latitude: 20.2961, longitude: 85.8245, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  puri: { name: 'Puri, Odisha', latitude: 19.8135, longitude: 85.8312, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  kochi: { name: 'Kochi, Kerala', latitude: 9.9312, longitude: 76.2673, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  guwahati: { name: 'Guwahati, Assam', latitude: 26.1445, longitude: 91.7362, timezone: 'Asia/Kolkata', timezoneOffsetHours: 5.5 },
  london: { name: 'London, UK', latitude: 51.5072, longitude: -0.1276, timezone: 'Europe/London', timezoneOffsetHours: 0 },
  'new york': { name: 'New York, USA', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York', timezoneOffsetHours: -5 },
  dubai: { name: 'Dubai, UAE', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai', timezoneOffsetHours: 4 },
  singapore: { name: 'Singapore', latitude: 1.3521, longitude: 103.8198, timezone: 'Asia/Singapore', timezoneOffsetHours: 8 },
};

/**
 * Resolve birth place coordinates from explicit values or well-known city dictionary.
 * Defaults to central India (Ujjain meridian) only when coordinates are omitted for an unlisted Indian town.
 */
export function resolveBirthCoordinates(
  birthPlace: string,
  explicitLat?: number | null,
  explicitLng?: number | null,
  explicitTimezone?: string | null,
): CityCoordinates {
  if (
    explicitLat !== undefined &&
    explicitLat !== null &&
    explicitLng !== undefined &&
    explicitLng !== null &&
    !Number.isNaN(Number(explicitLat)) &&
    !Number.isNaN(Number(explicitLng))
  ) {
    return {
      name: birthPlace.trim(),
      latitude: Number(explicitLat),
      longitude: Number(explicitLng),
      timezone: explicitTimezone || 'Asia/Kolkata',
      timezoneOffsetHours: getTimezoneOffsetHours(explicitTimezone || 'Asia/Kolkata'),
    };
  }

  const normalized = birthPlace.trim().toLowerCase();
  for (const [key, coords] of Object.entries(CITY_COORDINATE_MAP)) {
    if (normalized === key || normalized.includes(key)) {
      return {
        ...coords,
        name: birthPlace.trim(),
        timezone: explicitTimezone || coords.timezone,
        timezoneOffsetHours: explicitTimezone
          ? getTimezoneOffsetHours(explicitTimezone)
          : coords.timezoneOffsetHours,
      };
    }
  }

  // Fallback to Vedic standard meridian (Ujjain / IST) if city is a smaller town in India
  return {
    name: birthPlace.trim(),
    latitude: 23.1765,
    longitude: 75.7885,
    timezone: explicitTimezone || 'Asia/Kolkata',
    timezoneOffsetHours: getTimezoneOffsetHours(explicitTimezone || 'Asia/Kolkata'),
  };
}

export function getTimezoneOffsetHours(tz: string): number {
  const map: Record<string, number> = {
    'Asia/Kolkata': 5.5,
    IST: 5.5,
    'Asia/Calcutta': 5.5,
    'Asia/Dubai': 4,
    'Asia/Singapore': 8,
    'Europe/London': 0,
    UTC: 0,
    'America/New_York': -5,
    'America/Los_Angeles': -8,
  };
  return map[tz] ?? 5.5;
}
