const BASE_URL = '';

async function getStatusAnak(token) {
  const response = await fetch(`${BASE_URL}/api/status-anak`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const ct = response.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error(`Server mengembalikan respons tidak valid (${response.status}).`);
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Gagal mengambil data anak');
  return result.data || [];
}

export default getStatusAnak;
