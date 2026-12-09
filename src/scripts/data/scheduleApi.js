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

export async function getSchedules(token, { from, to } = {}) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const url = `${BASE_URL}/api/schedules${params.toString() ? '?' + params.toString() : ''}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const result = await readJson(response, 'Gagal mengambil jadwal');
  return result.data || [];
}

export async function createSchedule(token, payload) {
  const response = await fetch(`${BASE_URL}/api/schedules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  return readJson(response, 'Gagal membuat jadwal');
}

export async function deleteSchedule(token, id) {
  const response = await fetch(`${BASE_URL}/api/schedules/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return readJson(response, 'Gagal menghapus jadwal');
}

export default getSchedules;