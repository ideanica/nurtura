const BASE_URL = '';

async function getDashboardSummary(token) {
  const response = await fetch(`${BASE_URL}/api/dashboard/summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Server mengembalikan respons tidak valid (${response.status}).`);
  }

  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Gagal mengambil ringkasan dashboard');
  return result.data || {};
}

export default getDashboardSummary;
