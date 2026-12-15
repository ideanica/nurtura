// utils/date.js
// Helper tanggal kalender tanpa konversi timezone.

const pad = (value) => String(value).padStart(2, '0');

const toDateParts = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return {
      year: value.getFullYear(),
      month: value.getMonth() + 1,
      day: value.getDate(),
    };
  }

  const match = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  return { year, month, day };
};

const toDateOnly = (value) => {
  const parts = toDateParts(value);
  if (!parts) return null;
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
};

const addMonths = (value, months) => {
  const parts = toDateParts(value);
  if (!parts) return null;

  const bulan = Number(months) || 0;
  const total = parts.year * 12 + (parts.month - 1) + bulan;
  const year = Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12 + 1;

  // Hari terakhir bulan tujuan (mis. 31 Jan + 1 bulan -> 29/28 Feb).
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(parts.day, lastDay);

  return `${year}-${pad(month)}-${pad(day)}`;
};

module.exports = { toDateOnly, addMonths };
