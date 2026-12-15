import '../../../styles/report.css';
import { getOverdueImmunizations, recordImmunization, getVaccines } from '../../data/immunizationApi.js';
import getStatusAnak from '../../data/statusAnakApi.js';

const esc = (v = '') => String(v ?? '').replace(/[&<>'\"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[c]));
const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const ImmunizationPage = {
  async render() {
    if (!localStorage.getItem('token')) { window.location.hash = '/login'; return ''; }
    return `
      <main class="main-content page-shell">
        <div class="page-heading">
          <div class="page-heading-copy">
            <span class="eyebrow">Imunisasi</span>
            <h1>Imunisasi Terlambat</h1>
            <p>Daftar anak yang belum mendapat vaksin sesuai jadwal target.</p>
          </div>
        </div>
        <section class="form-card">
          <div class="form-card-heading">
            <h3>Catat Pemberian Imunisasi</h3>
            <p>Pilih anak dan vaksin, lalu simpan tanggal pemberian.</p>
          </div>
          <form id="immForm" class="record-form">
            <select id="immAnak"></select>
            <select id="immVaksin"></select>
            <input type="date" id="immTanggal" />
            <input type="text" id="immTempat" placeholder="Tempat" />
            <button type="submit" class="btn-primary">Simpan</button>
          </form>
        </section>
        <div class="table-container responsive-table-wrap">
          <table class="report-table responsive-data-table">
            <thead><tr><th>Anak</th><th>Vaksin</th><th>Target</th><th>Status</th></tr></thead>
            <tbody id="immBody"><tr class="table-state"><td colspan="4">Memuat...</td></tr></tbody>
          </table>
        </div>
      </main>`;
  },
  async afterRender() {
    const token = localStorage.getItem('token');
    const tbody = document.getElementById('immBody');
    const anakSelect = document.getElementById('immAnak');
    const vaksinSelect = document.getElementById('immVaksin');
    const [anakList, vaksinList] = await Promise.all([getStatusAnak(token).catch(() => []), getVaccines(token).catch(() => [])]);
    anakSelect.innerHTML = (anakList || []).map((a) => `<option value="${esc(String(a.id))}">${esc(a.nama)}</option>`).join('');
    vaksinSelect.innerHTML = (vaksinList || []).map((v) => `<option value="${esc(String(v.id))}">${esc(v.nama)}</option>`).join('');

    const load = async () => {
      try {
        const data = await getOverdueImmunizations(token);
        if (!data.length) { tbody.innerHTML = '<tr class="table-state"><td colspan="4">Tidak ada imunisasi terlambat.</td></tr>'; return; }
        tbody.innerHTML = data.map((d) => `
          <tr>
            <td data-label="Anak">${esc(d.nama_anak || '-')}</td>
            <td data-label="Vaksin">${esc(d.nama_vaksin || '-')}</td>
            <td data-label="Target">${esc(formatDate(d.tanggal_target))}</td>
            <td data-label="Status">${esc(d.status)}</td>
          </tr>`).join('');
      } catch (e) {
        tbody.innerHTML = `<tr class="table-state"><td colspan="4">${esc(e.message)}</td></tr>`;
      }
    };

    document.getElementById('immForm').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try {
        await recordImmunization(token, {
          anak_id: Number(anakSelect.value),
          vaccine_id: Number(vaksinSelect.value),
          status: 'sudah',
          tanggal_pemberian: document.getElementById('immTanggal').value || undefined,
          tempat: document.getElementById('immTempat').value || undefined,
        });
        await load();
      } catch (e) { alert(e.message); }
    });

    await load();
  },
};

export default ImmunizationPage;