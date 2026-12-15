const BASE_URL = '';

export async function getReportHistory(token) {
  const response = await fetch(`${BASE_URL}/api/riwayat-report`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : { message: 'Server mengembalikan respons yang tidak valid.' };

  if (!response.ok) {
    throw new Error(payload.message || 'Gagal mengambil data laporan pemeriksaan');
  }

  return payload.data || [];
}

export async function downloadReportCsv(token, params = {}) {
  const query = new URLSearchParams({ format: 'csv', ...params }).toString();
  const response = await fetch(`${BASE_URL}/api/report/pemeriksaan?${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    let message = 'Gagal mengunduh laporan CSV';
    try {
      const payload = await response.json();
      message = payload.message || message;
    } catch { /* respons bukan JSON */ }
    throw new Error(message);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'laporan-pemeriksaan.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
