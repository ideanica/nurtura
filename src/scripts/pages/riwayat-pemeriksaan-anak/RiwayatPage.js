import '../../../styles/report.css';
import getRiwayatAnak, { deleteRiwayat } from '../../data/riwayat-api.js';

const esc = (value = '') => String(value ?? '').replace(/[&<>'"]/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;'
}[char]));

const statusClass = (value = '') => String(value).trim().toLowerCase().replace(/\s+/g, '-');

const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatAge = (umur) => {
  if (umur == null || umur === '') return '-';
  const n = Number(umur);
  if (!Number.isFinite(n)) return '-';
  const tahun = Math.floor(n / 12);
  const bulan = n % 12;
  if (tahun > 0 && bulan > 0) return `${tahun} thn ${bulan} bln`;
  if (tahun > 0) return `${tahun} tahun`;
  return `${bulan} bulan`;
};

const RiwayatPage = {
  _data: [],
  _anakId: null,
  _token: null,

  async render() {
    if (!localStorage.getItem('token')) { window.location.hash = '/login'; return ''; }
    return `
      <main class="main-content page-shell">
        <div class="page-heading">
          <div class="page-heading-copy">
            <span class="eyebrow">Rekam jejak pemeriksaan</span>
            <h1>Riwayat Pemeriksaan</h1>
            <p>Seluruh pengukuran tinggi, berat, umur, dan status pertumbuhan anak yang pernah dicatat.</p>
          </div>
          <div class="page-heading-actions">
            <div class="page-count" id="historyCount" aria-live="polite">Memuat data...</div>
            <a href="#/anak" class="btn-secondary"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Data Anak</a>
          </div>
        </div>
        <div id="riwayatContent">
          <div class="table-container responsive-table-wrap">
            <table class="report-table responsive-data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Tanggal</th>
                  <th>Umur</th>
                  <th>Tinggi</th>
                  <th>Berat</th>
                  <th>Lingkar Kepala</th>
                  <th>Status</th>
                  <th>Catatan</th>
                  <th><span class="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody id="reportBody">
                <tr class="table-state"><td colspan="9"><span class="loading-dot"></span> Memuat riwayat...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Confirm delete dialog -->
        <dialog id="deleteRiwayatDialog" class="confirm-dialog" aria-labelledby="deleteRiwayatTitle">
          <div class="confirm-dialog-body">
            <span class="confirm-icon" aria-hidden="true"><i class="fa-solid fa-triangle-exclamation"></i></span>
            <div>
              <h2 id="deleteRiwayatTitle">Hapus data pemeriksaan?</h2>
              <p>Catatan pemeriksaan ini akan dihapus permanen. Status terbaru anak akan diperbarui ke pemeriksaan sebelumnya.</p>
              <p id="deleteRiwayatMessage" class="dialog-message" role="alert" aria-live="polite"></p>
            </div>
          </div>
          <div class="confirm-dialog-actions">
            <button id="cancelDeleteRiwayat" class="btn-back" type="button">Batal</button>
            <button id="confirmDeleteRiwayat" class="btn-hapus" type="button">Ya, hapus</button>
          </div>
        </dialog>
      </main>`;
  },

  async afterRender() {
    this._token = localStorage.getItem('token');
    this._anakId = localStorage.getItem('anak_id');
    const tbody = document.getElementById('reportBody');
    const count = document.getElementById('historyCount');

    // No child selected
    if (!this._anakId) {
      count.textContent = 'Belum ada anak dipilih';
      tbody.innerHTML = `
        <tr class="table-state">
          <td colspan="9">
            <strong>Pilih anak terlebih dahulu</strong>
            <span>Buka <a href="#/anak" class="table-state-link">Data Anak</a> lalu pilih salah satu anak untuk melihat riwayat pemeriksaannya.</span>
          </td>
        </tr>`;
      return;
    }

    // Bind delete dialog
    const dialog = document.getElementById('deleteRiwayatDialog');
    document.getElementById('cancelDeleteRiwayat')?.addEventListener('click', () => dialog?.close());

    await this._loadData();
  },

  async _loadData() {
    const tbody = document.getElementById('reportBody');
    const count = document.getElementById('historyCount');
    try {
      this._data = await getRiwayatAnak(this._anakId, this._token) || [];
      count.textContent = `${this._data.length} pemeriksaan`;
      this._renderRows();
    } catch (error) {
      count.textContent = 'Gagal memuat data';
      tbody.innerHTML = `
        <tr class="table-state table-error">
          <td colspan="9">
            <strong>Riwayat gagal dimuat</strong>
            <span>${esc(error.message || 'Silakan coba lagi.')}</span>
          </td>
        </tr>`;
    }
  },

  _renderRows() {
    const tbody = document.getElementById('reportBody');
    const count = document.getElementById('historyCount');
    count.textContent = `${this._data.length} pemeriksaan`;

    if (!this._data.length) {
      tbody.innerHTML = `
        <tr class="table-state">
          <td colspan="9">
            <strong>Belum ada riwayat</strong>
            <span>Data pemeriksaan anak akan muncul di sini setelah pemeriksaan pertama dicatat di halaman <a href="#/detail-anak" class="table-state-link">Detail Anak</a>.</span>
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = this._data.map((riwayat, index) => {
      const status = riwayat.status || '-';
      const lingkar = riwayat.lingkar_kepala != null ? `${esc(String(riwayat.lingkar_kepala))} cm` : '-';
      return `
        <tr>
          <td data-label="No">${index + 1}</td>
          <td data-label="Tanggal"><strong>${esc(formatDate(riwayat.tanggal_pemeriksaan))}</strong></td>
          <td data-label="Umur">${esc(formatAge(riwayat.umur_bulan))}</td>
          <td data-label="Tinggi">${esc(riwayat.tinggi_badan ?? '-')} cm</td>
          <td data-label="Berat">${esc(riwayat.berat_badan ?? '-')} kg</td>
          <td data-label="Lingkar Kepala">${lingkar}</td>
          <td data-label="Status"><span class="status-label ${statusClass(status)}">${esc(status)}</span></td>
          <td data-label="Catatan">${esc(riwayat.catatan || '-')}</td>
          <td data-label="Aksi">
            <button
              class="btn-hapus-riwayat"
              type="button"
              data-id="${esc(String(riwayat.id))}"
              aria-label="Hapus pemeriksaan tanggal ${esc(formatDate(riwayat.tanggal_pemeriksaan))}"
            >Hapus</button>
          </td>
        </tr>`;
    }).join('');

    // Bind delete buttons
    tbody.querySelectorAll('.btn-hapus-riwayat').forEach((btn) => {
      btn.addEventListener('click', () => this._openDeleteDialog(btn.dataset.id));
    });
  },

  _openDeleteDialog(riwayatId) {
    const dialog = document.getElementById('deleteRiwayatDialog');
    const confirmBtn = document.getElementById('confirmDeleteRiwayat');
    const message = document.getElementById('deleteRiwayatMessage');
    if (!dialog || !confirmBtn) return;
    message.textContent = '';
    confirmBtn.disabled = false;
    confirmBtn.textContent = 'Ya, hapus';

    // Remove previous listener to avoid stacking
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.replaceWith(newConfirmBtn);

    newConfirmBtn.addEventListener('click', async () => {
      newConfirmBtn.disabled = true;
      newConfirmBtn.textContent = 'Menghapus...';
      document.getElementById('deleteRiwayatMessage').textContent = '';
      try {
        await deleteRiwayat(riwayatId, this._token);
        dialog.close();
        await this._loadData();
      } catch (error) {
        document.getElementById('deleteRiwayatMessage').textContent = error.message || 'Gagal menghapus. Coba lagi.';
        newConfirmBtn.disabled = false;
        newConfirmBtn.textContent = 'Ya, hapus';
      }
    });

    dialog.showModal();
  },
};

export default RiwayatPage;
