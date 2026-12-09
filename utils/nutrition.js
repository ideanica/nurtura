// utils/nutrition.js
// Perhitungan status gizi standar (z-score) sederhana berbasis referensi WHO.
// Fokus fase 1: TB/U (HAZ) untuk klasifikasi stunting.

const BOY_HEIGHT_MEDIAN = {
  0: 49.9, 1: 54.7, 2: 58.4, 3: 61.4, 4: 63.9, 5: 65.9, 6: 67.6, 7: 69.2, 8: 70.6,
  9: 72.0, 10: 73.3, 11: 74.5, 12: 75.7, 13: 76.9, 14: 78.0, 15: 79.1, 16: 80.2,
  17: 81.2, 18: 82.3, 19: 83.2, 20: 84.2, 21: 85.1, 22: 86.0, 23: 86.9, 24: 87.8,
  30: 91.9, 36: 96.1, 42: 99.9, 48: 103.3, 54: 106.7, 60: 110.0,
};

const GIRL_HEIGHT_MEDIAN = {
  0: 49.1, 1: 53.7, 2: 57.1, 3: 59.8, 4: 62.1, 5: 64.0, 6: 65.7, 7: 67.3, 8: 68.7,
  9: 70.1, 10: 71.5, 11: 72.7, 12: 74.0, 13: 75.2, 14: 76.4, 15: 77.5, 16: 78.6,
  17: 79.7, 18: 80.7, 19: 81.7, 20: 82.7, 21: 83.6, 22: 84.6, 23: 85.5, 24: 86.4,
  30: 90.7, 36: 95.1, 42: 98.8, 48: 102.7, 54: 106.2, 60: 109.4,
};

const interpolate = (table, age) => {
  const ages = Object.keys(table).map(Number).sort((a, b) => a - b);
  if (age <= ages[0]) return table[ages[0]];
  if (age >= ages[ages.length - 1]) return table[ages[ages.length - 1]];
  let lower = ages[0];
  let upper = ages[ages.length - 1];
  for (let i = 0; i < ages.length - 1; i++) {
    if (age >= ages[i] && age <= ages[i + 1]) {
      lower = ages[i];
      upper = ages[i + 1];
      break;
    }
  }
  const t = (age - lower) / (upper - lower);
  return table[lower] + (table[upper] - table[lower]) * t;
};

const heightSD = (ageMonths) => {
  // Estimasi SD (cm) TB/U; berkisar 2.5-5 cm.
  if (ageMonths <= 12) return 2.9 + ageMonths * 0.05;
  if (ageMonths <= 24) return 3.5 + (ageMonths - 12) * 0.04;
  return 4.0 + Math.min(1.5, (ageMonths - 24) * 0.02);
};

const normalizeDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  const raw = String(value).trim();
  if (!raw) return null;
  const isoDateMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDateMatch) {
    const [, year, month, day] = isoDateMatch;
    const parsed = new Date(Number(year), Number(month) - 1, Number(day));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

exports.calculateAgeMonths = (birthDateValue, examDateValue) => {
  const birth = normalizeDate(birthDateValue);
  const exam = normalizeDate(examDateValue);
  if (!birth || !exam || exam < birth) return null;
  let months = (exam.getFullYear() - birth.getFullYear()) * 12 + exam.getMonth() - birth.getMonth();
  if (exam.getDate() < birth.getDate()) months -= 1;
  return Math.max(0, months);
};

exports.calculateHaz = (ageMonths, sex, heightCm) => {
  const age = Number(ageMonths);
  const height = Number(heightCm);
  if (!Number.isFinite(age) || !Number.isFinite(height) || height <= 0) return null;
  const table = String(sex || '').toLowerCase().includes('perempuan') ? GIRL_HEIGHT_MEDIAN : BOY_HEIGHT_MEDIAN;
  const median = interpolate(table, Math.min(60, Math.max(0, age)));
  const sd = heightSD(Math.min(60, Math.max(0, age)));
  if (!sd) return null;
  return (height - median) / sd;
};

exports.classifyNutrition = (haz) => {
  if (!Number.isFinite(haz)) return 'Belum diklasifikasi';
  if (haz < -3) return 'Severely Stunted';
  if (haz < -2) return 'Stunted';
  return 'Normal';
};

exports.calculateWaz = null; // placeholder for future BB/U
exports.calculateWhz = null; // placeholder for future BB/TB