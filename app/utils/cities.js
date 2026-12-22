// City coordinates from GeoNames (https://www.geonames.org/, cities15000.zip, CC BY 4.0).
// Moroccan cities use fixed 'UTC' because Morocco adopted permanent UTC+0 on 2026-09-20
// (Decree 2.26.530) and older ICU/tzdata builds still treat Africa/Casablanca as UTC+1.

const SUN_THU = [0, 1, 2, 3, 4]
const MON_FRI = [1, 2, 3, 4, 5]

const CITIES = [
  // Egypt (confirmed, Egyptian, Fri-Sat weekend)
  { id: 'cairo', ar: 'القاهرة', en: 'Cairo', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 30.06263, lon: 31.24967, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'giza', ar: 'الجيزة', en: 'Giza', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 30.00944, lon: 31.20861, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 31.20176, lon: 29.91582, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'mansoura', ar: 'المنصورة', en: 'Mansoura', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 31.03637, lon: 31.38069, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'tanta', ar: 'طنطا', en: 'Tanta', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 30.78847, lon: 31.00192, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'zagazig', ar: 'الزقازيق', en: 'Zagazig', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 30.58768, lon: 31.502, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'port-said', ar: 'بورسعيد', en: 'Port Said', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 31.26531, lon: 32.3019, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'suez', ar: 'السويس', en: 'Suez', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 29.97371, lon: 32.52627, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'ismailia', ar: 'الإسماعيلية', en: 'Ismailia', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 30.60427, lon: 32.27225, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'fayoum', ar: 'الفيوم', en: 'Fayoum', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 29.30995, lon: 30.8418, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'minya', ar: 'المنيا', en: 'Minya', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 28.09193, lon: 30.75813, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'asyut', ar: 'أسيوط', en: 'Asyut', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 27.18096, lon: 31.18368, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'sohag', ar: 'سوهاج', en: 'Sohag', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 26.55695, lon: 31.69478, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'luxor', ar: 'الأقصر', en: 'Luxor', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 25.69893, lon: 32.6421, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'aswan', ar: 'أسوان', en: 'Aswan', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 24.09082, lon: 32.89942, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'hurghada', ar: 'الغردقة', en: 'Hurghada', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 27.25738, lon: 33.81291, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'sharm-el-sheikh', ar: 'شرم الشيخ', en: 'Sharm El Sheikh', countryCode: 'EG', countryAr: 'مصر', countryEn: 'Egypt', confirmed: true, lat: 27.91582, lon: 34.32995, tz: 'Africa/Cairo', method: 'Egyptian', defaultWorkDays: SUN_THU },

  // Saudi Arabia (confirmed, UmmAlQura, Ramadan Isha +30m, Fri-Sat weekend)
  { id: 'riyadh', ar: 'الرياض', en: 'Riyadh', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 24.68773, lon: 46.72185, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'jeddah', ar: 'جدة', en: 'Jeddah', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 21.49012, lon: 39.18624, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'makkah', ar: 'مكة المكرمة', en: 'Makkah', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 21.42664, lon: 39.82563, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'madinah', ar: 'المدينة المنورة', en: 'Madinah', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 24.46861, lon: 39.61417, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'dammam', ar: 'الدمام', en: 'Dammam', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 26.43442, lon: 50.10326, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'khobar', ar: 'الخبر', en: 'Khobar', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 26.27944, lon: 50.20833, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'taif', ar: 'الطائف', en: 'Taif', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 21.27028, lon: 40.41583, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'buraydah', ar: 'بريدة', en: 'Buraydah', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 26.32599, lon: 43.97497, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'tabuk', ar: 'تبوك', en: 'Tabuk', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 28.3998, lon: 36.57151, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },
  { id: 'abha', ar: 'أبها', en: 'Abha', countryCode: 'SA', countryAr: 'السعودية', countryEn: 'Saudi Arabia', confirmed: true, lat: 18.21639, lon: 42.50528, tz: 'Asia/Riyadh', method: 'UmmAlQura', saudiRamadanIsha: true, defaultWorkDays: SUN_THU },

  // UAE (confirmed, Dubai + asr -2 for adhan 4.4.6, Sat-Sun weekend)
  { id: 'dubai', ar: 'دبي', en: 'Dubai', countryCode: 'AE', countryAr: 'الإمارات', countryEn: 'United Arab Emirates', confirmed: true, lat: 25.07725, lon: 55.30927, tz: 'Asia/Dubai', method: 'Dubai', adjustments: { asr: -2 }, defaultWorkDays: MON_FRI },
  { id: 'abu-dhabi', ar: 'أبوظبي', en: 'Abu Dhabi', countryCode: 'AE', countryAr: 'الإمارات', countryEn: 'United Arab Emirates', confirmed: true, lat: 24.45118, lon: 54.39696, tz: 'Asia/Dubai', method: 'Dubai', adjustments: { asr: -2 }, defaultWorkDays: MON_FRI },
  { id: 'sharjah', ar: 'الشارقة', en: 'Sharjah', countryCode: 'AE', countryAr: 'الإمارات', countryEn: 'United Arab Emirates', confirmed: true, lat: 25.3342, lon: 55.41221, tz: 'Asia/Dubai', method: 'Dubai', adjustments: { asr: -2 }, defaultWorkDays: MON_FRI },
  { id: 'al-ain', ar: 'العين', en: 'Al Ain', countryCode: 'AE', countryAr: 'الإمارات', countryEn: 'United Arab Emirates', confirmed: true, lat: 24.19167, lon: 55.76056, tz: 'Asia/Dubai', method: 'Dubai', adjustments: { asr: -2 }, defaultWorkDays: MON_FRI },

  // Qatar (confirmed, Qatar, Fri-Sat weekend)
  { id: 'doha', ar: 'الدوحة', en: 'Doha', countryCode: 'QA', countryAr: 'قطر', countryEn: 'Qatar', confirmed: true, lat: 25.28545, lon: 51.53096, tz: 'Asia/Qatar', method: 'Qatar', defaultWorkDays: SUN_THU },

  // Kuwait (confirmed, Kuwait, Fri-Sat weekend)
  { id: 'kuwait', ar: 'مدينة الكويت', en: 'Kuwait City', countryCode: 'KW', countryAr: 'الكويت', countryEn: 'Kuwait', confirmed: true, lat: 29.367, lon: 47.97429, tz: 'Asia/Kuwait', method: 'Kuwait', defaultWorkDays: SUN_THU },

  // Morocco (confirmed, custom 19/17, dhuhr +5, maghrib +5, fixed UTC, Sat-Sun weekend)
  { id: 'casablanca', ar: 'الدار البيضاء', en: 'Casablanca', countryCode: 'MA', countryAr: 'المغرب', countryEn: 'Morocco', confirmed: true, lat: 33.58831, lon: -7.61138, tz: 'UTC', method: 'Other', fajrAngle: 19, ishaAngle: 17, adjustments: { dhuhr: 5, maghrib: 5 }, defaultWorkDays: MON_FRI },
  { id: 'rabat', ar: 'الرباط', en: 'Rabat', countryCode: 'MA', countryAr: 'المغرب', countryEn: 'Morocco', confirmed: true, lat: 34.01325, lon: -6.83255, tz: 'UTC', method: 'Other', fajrAngle: 19, ishaAngle: 17, adjustments: { dhuhr: 5, maghrib: 5 }, defaultWorkDays: MON_FRI },
  { id: 'marrakesh', ar: 'مراكش', en: 'Marrakesh', countryCode: 'MA', countryAr: 'المغرب', countryEn: 'Morocco', confirmed: true, lat: 31.63416, lon: -7.99994, tz: 'UTC', method: 'Other', fajrAngle: 19, ishaAngle: 17, adjustments: { dhuhr: 5, maghrib: 5 }, defaultWorkDays: MON_FRI },

  // Tunisia (confirmed, custom 18/18, dhuhr +6, maghrib +3, Sat-Sun weekend)
  { id: 'tunis', ar: 'تونس', en: 'Tunis', countryCode: 'TN', countryAr: 'تونس', countryEn: 'Tunisia', confirmed: true, lat: 36.81897, lon: 10.16579, tz: 'Africa/Tunis', method: 'Other', fajrAngle: 18, ishaAngle: 18, adjustments: { dhuhr: 6, maghrib: 3 }, defaultWorkDays: MON_FRI },

  // Unconfirmed countries (confirmed: false)
  { id: 'manama', ar: 'المنامة', en: 'Manama', countryCode: 'BH', countryAr: 'البحرين', countryEn: 'Bahrain', confirmed: false, lat: 26.22787, lon: 50.58565, tz: 'Asia/Bahrain', method: 'UmmAlQura', defaultWorkDays: SUN_THU },
  { id: 'muscat', ar: 'مسقط', en: 'Muscat', countryCode: 'OM', countryAr: 'عُمان', countryEn: 'Oman', confirmed: false, lat: 23.58413, lon: 58.40778, tz: 'Asia/Muscat', method: 'Other', fajrAngle: 18, ishaAngle: 18, defaultWorkDays: SUN_THU },
  { id: 'amman', ar: 'عمّان', en: 'Amman', countryCode: 'JO', countryAr: 'الأردن', countryEn: 'Jordan', confirmed: false, lat: 31.95522, lon: 35.94503, tz: 'Asia/Amman', method: 'Karachi', defaultWorkDays: SUN_THU },
  { id: 'jerusalem', ar: 'القدس', en: 'Jerusalem', countryCode: 'PS', countryAr: 'فلسطين', countryEn: 'Palestine', confirmed: false, lat: 31.76904, lon: 35.21633, tz: 'Asia/Hebron', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'ramallah', ar: 'رام الله', en: 'Ramallah', countryCode: 'PS', countryAr: 'فلسطين', countryEn: 'Palestine', confirmed: false, lat: 31.89964, lon: 35.20422, tz: 'Asia/Hebron', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'gaza', ar: 'غزة', en: 'Gaza', countryCode: 'PS', countryAr: 'فلسطين', countryEn: 'Palestine', confirmed: false, lat: 31.50161, lon: 34.46672, tz: 'Asia/Gaza', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'beirut', ar: 'بيروت', en: 'Beirut', countryCode: 'LB', countryAr: 'لبنان', countryEn: 'Lebanon', confirmed: false, lat: 33.89332, lon: 35.50157, tz: 'Asia/Beirut', method: 'Egyptian', defaultWorkDays: MON_FRI },
  { id: 'damascus', ar: 'دمشق', en: 'Damascus', countryCode: 'SY', countryAr: 'سوريا', countryEn: 'Syria', confirmed: false, lat: 33.5102, lon: 36.29128, tz: 'Asia/Damascus', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'tripoli', ar: 'طرابلس', en: 'Tripoli', countryCode: 'LY', countryAr: 'ليبيا', countryEn: 'Libya', confirmed: false, lat: 32.88743, lon: 13.18733, tz: 'Africa/Tripoli', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'khartoum', ar: 'الخرطوم', en: 'Khartoum', countryCode: 'SD', countryAr: 'السودان', countryEn: 'Sudan', confirmed: false, lat: 15.55177, lon: 32.53241, tz: 'Africa/Khartoum', method: 'Egyptian', defaultWorkDays: SUN_THU },
  { id: 'baghdad', ar: 'بغداد', en: 'Baghdad', countryCode: 'IQ', countryAr: 'العراق', countryEn: 'Iraq', confirmed: false, lat: 33.34058, lon: 44.40088, tz: 'Asia/Baghdad', method: 'MuslimWorldLeague', defaultWorkDays: SUN_THU },
  { id: 'algiers', ar: 'الجزائر', en: 'Algiers', countryCode: 'DZ', countryAr: 'الجزائر', countryEn: 'Algeria', confirmed: false, lat: 36.73225, lon: 3.08746, tz: 'Africa/Algiers', method: 'MuslimWorldLeague', defaultWorkDays: SUN_THU },
  { id: 'sanaa', ar: 'صنعاء', en: 'Sanaa', countryCode: 'YE', countryAr: 'اليمن', countryEn: 'Yemen', confirmed: false, lat: 15.35452, lon: 44.20646, tz: 'Asia/Aden', method: 'UmmAlQura', defaultWorkDays: SUN_THU }
]

const CITY_BY_ID = new Map(CITIES.map(city => [city.id, city]))

const TZ_TO_CITY_ID = {
  'Africa/Cairo': 'cairo',
  'Asia/Riyadh': 'riyadh',
  'Asia/Dubai': 'dubai',
  'Asia/Qatar': 'doha',
  'Asia/Kuwait': 'kuwait',
  'Africa/Casablanca': 'casablanca',
  'Africa/Tunis': 'tunis',
  'Asia/Bahrain': 'manama',
  'Asia/Muscat': 'muscat',
  'Asia/Amman': 'amman',
  'Asia/Hebron': 'ramallah',
  'Asia/Jerusalem': 'jerusalem',
  'Asia/Gaza': 'gaza',
  'Asia/Beirut': 'beirut',
  'Asia/Damascus': 'damascus',
  'Africa/Tripoli': 'tripoli',
  'Africa/Khartoum': 'khartoum',
  'Asia/Baghdad': 'baghdad',
  'Africa/Algiers': 'algiers',
  'Asia/Aden': 'sanaa'
}

function getCityById (id) {
  return CITY_BY_ID.get(id) || CITY_BY_ID.get('riyadh')
}

function isValidCityId (id) {
  return typeof id === 'string' && CITY_BY_ID.has(id)
}

function defaultCityForTimeZone (timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  return TZ_TO_CITY_ID[timeZone] || 'riyadh'
}

export {
  CITIES,
  getCityById,
  isValidCityId,
  defaultCityForTimeZone
}
