import '../../../styles/report.css';
import getStatusAnak from '../../data/statusAnakApi.js';
import { downloadReportCsv } from '../../data/reportApi.js';

const esc = (v = '') => String(v ?? '').replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[c]));
const statusClass = (v = '') => String(v).trim().toLowerCase().replace(/\s+/g, '-');

const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatAge = (value) => {
  if (value == null || value === '') return '-';
  const n = Number(value);
  if (!Number.isFinite(n)) return '-';
  const tahun = Math.floor(n / 12);
  const bulan = n % 12;
  if (tahun > 0 && bulan > 0) return `${tahun} thn ${bulan} bln`;
  if (tahun > 0) return `${tahun} tahun`;
  return `${bulan} bulan`;
};

const ReportPage = {
  async render() {
    if (!localStorage.getItem('token')) { window.location.hash = '/login'; return ''; }
    return `
      <main class="main-content page-shell">
        <div class="page-heading">
          <div class="page-heading-copy">
            <span class="eyebrow">Ringkasan data</span>
            <h1>Laporan Pertumbuhan</h1>
            <p>Pemeriksaan terbaru setiap anak. Anak yang belum diperiksa tetap tercatat tanpa nilai pengukuran palsu.</p>
          </div>
          <div class="page-count" id="reportCount" aria-live="polite">Memuat data...</div>
          <button id="exportCsvButton" class="btn-secondary" type="button"><i class="fa-solid fa-download" aria-hidden="true"></i> Unduh CSV pemeriksaan</button>
        </div>
        <div class="search-container report-search" role="search">
          <span class="search-icon" aria-hidden="true"><i class="fa-solid fa-magnifying-glass"></i></span>
          <input type="search" id="searchInput" aria-label="Cari data anak" placeholder="Cari nama, identitas, alamat, atau status..." autocomplete="off" />
          <button id="clearSearch" class="clear-search" type="button" aria-label="Hapus pencarian" hidden>Hapus</button>
        </div>
        <div class="table-container responsive-table-wrap">
          <table class="report-table responsive-data-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>Jenis Kelamin</th>
                <th>Orang Tua</th>
                <th>Pemeriksaan Terakhir</th>
                <th>Umur (saat periksa)</th>
                <th>Tinggi</th>
                <th>Berat</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody id="reportBody">
              <tr class="table-state"><td colspan="9"><span class="loading-dot"></span> Memuat laporan...</td></tr>
            </tbody>
          </table>
        </div>
      </main>`;
  },

  async afterRender() {
    const token = localStorage.getItem('token');
    const tbody = document.getElementById('reportBody');
    const count = document.getElementById('reportCount');
    const searchInput = document.getElementById('searchInput');
    const clearSearch = document.getElementById('clearSearch');

    const renderRows = (items, total) => {
      count.textContent = items.length === total
        ? `${total} anak`
        : `${items.length} dari ${total} anak`;
      if (!items.length) {
        tbody.innerHTML = `
          <tr class="table-state">
            <td colspan="9">
              <strong>Data tidak ditemukan</strong>
              <span>Coba gunakan kata kunci yang berbeda.</span>
            </td>
          </tr>`;
        return;
      }
      tbody.innerHTML = items.map((anak, index) => {
        const label = anak.label || 'Belum diperiksa';
        const tinggi = anak.tinggi_badan == null ? '-' : `${esc(String(anak.tinggi_badan))} cm`;
        const berat = anak.berat_badan == null ? '-' : `${esc(String(anak.berat_badan))} kg`;
        return `
          <tr>
            <td data-label="No">${index + 1}</td>
            <td data-label="Nama">
              <button
                class="report-name-btn"
                type="button"
                data-id="${esc(String(anak.id))}"
                aria-label="Buka detail ${esc(anak.nama)}"
              ><strong>${esc(anak.nama || '-')}</strong></button>
            </td>
            <td data-label="Jenis Kelamin">${esc(anak.jenis_kelamin || '-')}</td>
            <td data-label="Orang Tua">${esc(anak.nama_orang_tua || '-')}</td>
            <td data-label="Pemeriksaan Terakhir">${esc(formatDate(anak.last_checkup_at))}</td>
            <td data-label="Umur">${esc(formatAge(anak.umur_bulan))}</td>
            <td data-label="Tinggi">${esc(tinggi)}</td>
            <td data-label="Berat">${esc(berat)}</td>
            <td data-label="Status">
              <span class="status-label ${statusClass(label)}">${esc(label)}</span>
            </td>
          </tr>`;
      }).join('');

      // Navigate to detail on name click
      tbody.querySelectorAll('.report-name-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          localStorage.setItem('anak_id', btn.dataset.id);
          window.location.hash = '/detail-anak';
        });
      });
    };

    try {
      const data = await getStatusAnak(token) || [];
      renderRows(data, data.length);

      const filterData = () => {
        const q = searchInput.value.trim().toLowerCase();
        clearSearch.hidden = !q;
        if (!q) { renderRows(data, data.length); return; }
        const filtered = data.filter((anak) =>
          [anak.nama, anak.nomor_identitas, anak.nama_orang_tua, anak.alamat, anak.jenis_kelamin, anak.label]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q))
        );
        renderRows(filtered, data.length);
      };

      searchInput.addEventListener('input', filterData);
      clearSearch.addEventListener('click', () => {
        searchInput.value = '';
        filterData();
        searchInput.focus();
      });

      const exportButton = document.getElementById('exportCsvButton');
      exportButton?.addEventListener('click', async () => {
        const originalText = exportButton.textContent;
        exportButton.disabled = true;
        exportButton.textContent = 'Mengunduh...';
        try {
          await downloadReportCsv(token);
        } catch (error) {
          exportButton.textContent = error.message || 'Gagal mengunduh CSV';
          setTimeout(() => { exportButton.textContent = originalText; }, 2500);
          return;
        } finally {
          exportButton.disabled = false;
        }
        exportButton.textContent = originalText;
      });
    } catch (error) {
      count.textContent = 'Gagal memuat data';
      tbody.innerHTML = `
        <tr class="table-state table-error">
          <td colspan="9">
            <strong>Laporan gagal dimuat</strong>
            <span>${esc(error.message || 'Silakan coba lagi beberapa saat.')}</span>
          </td>
        </tr>`;
    }
  },
};

export default ReportPage;
