import '../../../styles/report.css';
import { getOverdueImmunizations, recordImmunization, getVaccines } from '../../data/immunizationApi.js';
import getStatusAnak from '../../data/statusAnakApi.js';

const esc = (v = '') => String(v ?? '').replace(/[&<>'\"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '\"': '&quot;' }[c]));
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
          <div class="page-heading-actions">
            <button id="openImmDialog" class="btn-primary" type="button"><i class="fa-solid fa-syringe" aria-hidden="true"></i> Catat Imunisasi</button>
          </div>
        </div>

        <div class="table-container responsive-table-wrap">
          <table class="report-table responsive-data-table">
            <thead><tr><th>Anak</th><th>Vaksin</th><th>Target</th><th>Status</th></tr></thead>
            <tbody id="immBody"><tr class="table-state"><td colspan="4">Memuat...</td></tr></tbody>
          </table>
        </div>

        <dialog id="immDialog" class="editor-dialog" aria-labelledby="immDialogTitle">
          <form id="immForm" class="dialog-form" novalidate>
            <div class="dialog-heading">
              <div><span class="eyebrow">Catatan imunisasi</span><h2 id="immDialogTitle">Catat Pemberian Imunisasi</h2><p>Pilih anak dan vaksin, lalu simpan tanggal pemberian.</p></div>
              <button type="button" class="dialog-x" id="closeImmDialog" aria-label="Tutup"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
            </div>
            <div class="dialog-grid">
              <label class="dialog-field" for="immAnak"><span>Anak *</span><select id="immAnak" name="anak_id" required><option value="">Pilih anak</option></select></label>
              <label class="dialog-field" for="immVaksin"><span>Vaksin *</span><select id="immVaksin" name="vaccine_id" required><option value="">Pilih vaksin</option></select></label>
              <label class="dialog-field" for="immTanggal"><span>Tanggal pemberian *</span><input type="date" id="immTanggal" name="tanggal_pemberian" required /></label>
              <label class="dialog-field" for="immTempat"><span>Tempat pemberian</span><input type="text" id="immTempat" name="tempat" placeholder="Contoh: Posyandu Melati" maxlength="150" /></label>
            </div>
            <p id="immMessage" class="dialog-message" role="alert" aria-live="polite"></p>
            <div class="dialog-actions">
              <button type="button" class="btn-secondary" id="cancelImmDialog">Batal</button>
              <button type="submit" class="btn-primary save-action" id="saveImmBtn"><span>Simpan Imunisasi</span></button>
            </div>
          </form>
        </dialog>
      </main>`;
  },

  async afterRender() {
    const token = localStorage.getItem('token');
    const tbody = document.getElementById('immBody');
    const anakSelect = document.getElementById('immAnak');
    const vaksinSelect = document.getElementById('immVaksin');
    const form = document.getElementById('immForm');
    const dialog = document.getElementById('immDialog');
    const message = document.getElementById('immMessage');
    const saveButton = document.getElementById('saveImmBtn');
    const [anakList, vaksinList] = await Promise.all([getStatusAnak(token).catch(() => []), getVaccines(token).catch(() => [])]);
    anakSelect.innerHTML = `<option value="">Pilih anak</option>${(anakList || []).map((a) => `<option value="${esc(String(a.id))}">${esc(a.nama)}</option>`).join('')}`;
    vaksinSelect.innerHTML = `<option value="">Pilih vaksin</option>${(vaksinList || []).map((v) => `<option value="${esc(String(v.id))}">${esc(v.nama)}</option>`).join('')}`;

    const today = new Date().toISOString().slice(0, 10);
    const tanggalInput = document.getElementById('immTanggal');
    tanggalInput.value = today;
    tanggalInput.max = today;

    const openDialog = () => {
      message.textContent = '';
      message.className = 'dialog-message';
      dialog.showModal();
    };
    const closeDialog = () => dialog.close();
    document.getElementById('openImmDialog').addEventListener('click', openDialog);
    document.getElementById('closeImmDialog').addEventListener('click', closeDialog);
    document.getElementById('cancelImmDialog').addEventListener('click', closeDialog);
    dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDialog(); });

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

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      message.textContent = '';
      message.className = 'dialog-message';
      if (!form.checkValidity()) { form.reportValidity(); return; }
      saveButton.disabled = true;
      saveButton.querySelector('span').textContent = 'Menyimpan...';
      try {
        await recordImmunization(token, {
          anak_id: Number(anakSelect.value),
          vaccine_id: Number(vaksinSelect.value),
          status: 'sudah',
          tanggal_pemberian: tanggalInput.value || undefined,
          tempat: document.getElementById('immTempat').value.trim() || undefined,
        });
        form.reset();
        tanggalInput.value = today;
        closeDialog();
        await load();
      } catch (e) {
        message.textContent = e.message || 'Imunisasi gagal disimpan. Coba lagi.';
      } finally {
        saveButton.disabled = false;
        saveButton.querySelector('span').textContent = 'Simpan Imunisasi';
      }
    });

    await load();
  },
};

export default ImmunizationPage;
