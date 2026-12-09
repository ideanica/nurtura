const BASE_URL = '';

async function getStatistik(token) {
  const response = await fetch(`${BASE_URL}/api/statistik`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const ct = response.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error(`Server mengembalikan respons tidak valid (${response.status}).`);
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Gagal mengambil statistik');
  return result.data || {};
}

export default getStatistik;
