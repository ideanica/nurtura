const BASE_URL = '';

async function readJson(response, fallback) {
  const ct = response.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    const text = await response.text();
    throw new Error(`Server mengembalikan respons tidak valid (${response.status}). ${text.slice(0, 80)}`);
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || data.error || fallback);
  return data;
}

export async function getVaccines(token) {
  const response = await fetch(`${BASE_URL}/api/vaccines`, { headers: { Authorization: `Bearer ${token}` } });
  const result = await readJson(response, 'Gagal mengambil vaksin');
  return result.data || [];
}

export async function getChildImmunizations(token, anakId) {
  const response = await fetch(`${BASE_URL}/api/immunization/${anakId}`, { headers: { Authorization: `Bearer ${token}` } });
  const result = await readJson(response, 'Gagal mengambil imunisasi');
  return result.data || [];
}

export async function recordImmunization(token, payload) {
  const response = await fetch(`${BASE_URL}/api/immunization`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  return readJson(response, 'Gagal mencatat imunisasi');
}

export async function getOverdueImmunizations(token) {
  const response = await fetch(`${BASE_URL}/api/immunization/overdue`, { headers: { Authorization: `Bearer ${token}` } });
  const result = await readJson(response, 'Gagal mengambil terlambat');
  return result.data || [];
}

export default { getVaccines, getChildImmunizations, recordImmunization, getOverdueImmunizations };