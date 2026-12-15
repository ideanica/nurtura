// utils/validation.js
// Validasi input yang dipakai bersama oleh controller.

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

// Mengembalikan true jika nilai berupa tanggal kalender valid "YYYY-MM-DD".
const isDateOnly = (value) => {
  if (typeof value !== 'string') return false;
  const match = value.trim().match(DATE_ONLY_PATTERN);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const todayDateOnly = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const isFutureDateOnly = (value) => isDateOnly(value) && value > todayDateOnly();

const parsePositiveInt = (value) => {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
};

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,100}$/;

module.exports = {
  isDateOnly,
  isFutureDateOnly,
  todayDateOnly,
  parsePositiveInt,
  USERNAME_PATTERN,
};
