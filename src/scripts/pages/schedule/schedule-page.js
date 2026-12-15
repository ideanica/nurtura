import '../../../styles/report.css';
import { getSchedules, createSchedule, deleteSchedule } from '../../data/scheduleApi.js';

const esc = (v = '') => String(v ?? '').replace(/[&<>'\"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '\"': '&quot;' }[c]));

const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const SchedulePage = {
  async render() {
    if (!localStorage.getItem('token')) { window.location.hash = '/login'; return ''; }
    return `
      <main class="main-content page-shell">
        <div class="page-heading">
          <div class="page-heading-copy">
            <span class="eyebrow">Agenda</span>
            <h1>Jadwal Kegiatan</h1>
            <p>Buat jadwal hari Posyandu, imunisasi, PMT, penyuluhan, dan kunjungan rumah.</p>
          </div>
          <div class="page-heading-actions">
            <button id="openScheduleDialog" class="btn-primary" type="button"><i class="fa-solid fa-plus" aria-hidden="true"></i> Tambah Jadwal</button>
          </div>
        </div>

        <div class="table-container responsive-table-wrap">
          <table class="report-table responsive-data-table">
            <thead><tr><th>Tanggal</th><th>Jenis</th><th>Judul</th><th>Lokasi</th><th>Aksi</th></tr></thead>
            <tbody id="scheduleBody"><tr class="table-state"><td colspan="5">Memuat...</td></tr></tbody>
          </table>
        </div>

        <dialog id="scheduleDialog" class="editor-dialog" aria-labelledby="scheduleDialogTitle">
          <form id="scheduleForm" class="dialog-form" novalidate>
            <div class="dialog-heading">
              <div><span class="eyebrow">Agenda baru</span><h2 id="scheduleDialogTitle">Tambah Jadwal</h2><p>Isi detail kegiatan Posyandu yang akan datang.</p></div>
              <button type="button" class="dialog-x" id="closeScheduleDialog" aria-label="Tutup"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
            </div>
            <div class="dialog-grid">
              <label class="dialog-field" for="schTanggal"><span>Tanggal *</span><input type="date" id="schTanggal" name="tanggal" required /></label>
              <label class="dialog-field" for="schMulai"><span>Waktu mulai</span><input type="time" id="schMulai" name="waktu_mulai" /></label>
              <label class="dialog-field" for="schJenis"><span>Jenis kegiatan *</span><select id="schJenis" name="jenis" required>
                <option value="">Pilih jenis kegiatan</option>
                <option>Posyandu rutin</option><option>Imunisasi</option><option>PMT</option><option>Penyuluhan</option><option>Kunjungan rumah</option>
              </select></label>
              <label class="dialog-field" for="schLokasi"><span>Lokasi</span><input type="text" id="schLokasi" name="lokasi" placeholder="Contoh: Balai Posyandu" maxlength="150" /></label>
              <label class="dialog-field dialog-wide" for="schJudul"><span>Judul kegiatan *</span><input type="text" id="schJudul" name="judul" placeholder="Contoh: Posyandu rutin bulanan" maxlength="150" required /></label>
            </div>
            <p id="scheduleMessage" class="dialog-message" role="alert" aria-live="polite"></p>
            <div class="dialog-actions">
              <button type="button" class="btn-secondary" id="cancelScheduleDialog">Batal</button>
              <button type="submit" class="btn-primary save-action" id="saveScheduleBtn"><span>Simpan Jadwal</span></button>
            </div>
          </form>
        </dialog>

        <dialog id="deleteScheduleDialog" class="confirm-dialog" aria-labelledby="deleteScheduleTitle">
          <div class="confirm-dialog-body">
            <span class="confirm-icon" aria-hidden="true"><i class="fa-solid fa-triangle-exclamation"></i></span>
            <div>
              <h2 id="deleteScheduleTitle">Hapus jadwal ini?</h2>
              <p>Jadwal kegiatan akan dihapus permanen dan tidak dapat dikembalikan.</p>
              <p id="deleteScheduleMessage" class="dialog-message" role="alert" aria-live="polite"></p>
            </div>
          </div>
          <div class="confirm-dialog-actions">
            <button id="cancelDeleteSchedule" class="btn-back" type="button">Batal</button>
            <button id="confirmDeleteSchedule" class="btn-hapus" type="button">Ya, hapus</button>
          </div>
        </dialog>
      </main>`;
  },

  async afterRender() {
    const token = localStorage.getItem('token');
    const tbody = document.getElementById('scheduleBody');
    const form = document.getElementById('scheduleForm');
    const dialog = document.getElementById('scheduleDialog');
    const message = document.getElementById('scheduleMessage');
    const saveButton = document.getElementById('saveScheduleBtn');
    const deleteDialog = document.getElementById('deleteScheduleDialog');
    const deleteMessage = document.getElementById('deleteScheduleMessage');
    const confirmDeleteBtn = document.getElementById('confirmDeleteSchedule');
    let pendingDeleteId = null;

    const openDialog = () => {
      message.textContent = '';
      message.className = 'dialog-message';
      dialog.showModal();
    };
    const closeDialog = () => dialog.close();

    document.getElementById('openScheduleDialog').addEventListener('click', openDialog);
    document.getElementById('closeScheduleDialog').addEventListener('click', closeDialog);
    document.getElementById('cancelScheduleDialog').addEventListener('click', closeDialog);
    dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDialog(); });

    document.getElementById('cancelDeleteSchedule').addEventListener('click', () => deleteDialog.close());
    deleteDialog.addEventListener('click', (event) => { if (event.target === deleteDialog) deleteDialog.close(); });

    const load = async () => {
      try {
        const data = await getSchedules(token);
        if (!data.length) { tbody.innerHTML = '<tr class="table-state"><td colspan="5">Belum ada jadwal.</td></tr>'; return; }
        tbody.innerHTML = data.map((s) => `
          <tr>
            <td data-label="Tanggal">${esc(formatDate(s.tanggal))} ${esc(s.waktu_mulai || '')}</td>
            <td data-label="Jenis">${esc(s.jenis || '-')}</td>
            <td data-label="Judul">${esc(s.judul || '-')}</td>
            <td data-label="Lokasi">${esc(s.lokasi || '-')}</td>
            <td data-label="Aksi"><button class="btn-delete" type="button" data-id="${esc(String(s.id))}"><i class="fa-solid fa-trash-can" aria-hidden="true"></i> Hapus</button></td>
          </tr>`).join('');
        tbody.querySelectorAll('.btn-delete').forEach((btn) => {
          btn.addEventListener('click', () => {
            pendingDeleteId = btn.dataset.id;
            deleteMessage.textContent = '';
            deleteMessage.className = 'dialog-message';
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.textContent = 'Ya, hapus';
            deleteDialog.showModal();
          });
        });
      } catch (e) {
        tbody.innerHTML = `<tr class="table-state"><td colspan="5">${esc(e.message)}</td></tr>`;
      }
    };

    confirmDeleteBtn.addEventListener('click', async () => {
      if (!pendingDeleteId) return;
      confirmDeleteBtn.disabled = true;
      confirmDeleteBtn.textContent = 'Menghapus...';
      deleteMessage.textContent = '';
      deleteMessage.className = 'dialog-message';
      try {
        await deleteSchedule(token, pendingDeleteId);
        pendingDeleteId = null;
        deleteDialog.close();
        await load();
      } catch (e) {
        deleteMessage.textContent = e.message || 'Jadwal gagal dihapus. Coba lagi.';
        deleteMessage.className = 'dialog-message';
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.textContent = 'Ya, hapus';
      }
    });

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      message.textContent = '';
      message.className = 'dialog-message';
      if (!form.checkValidity()) { form.reportValidity(); return; }
      saveButton.disabled = true;
      saveButton.querySelector('span').textContent = 'Menyimpan...';
      try {
        await createSchedule(token, {
          tanggal: document.getElementById('schTanggal').value,
          waktu_mulai: document.getElementById('schMulai').value || null,
          jenis: document.getElementById('schJenis').value,
          judul: document.getElementById('schJudul').value.trim(),
          lokasi: document.getElementById('schLokasi').value.trim(),
        });
        form.reset();
        closeDialog();
        await load();
      } catch (e) {
        message.textContent = e.message || 'Jadwal gagal disimpan. Coba lagi.';
      } finally {
        saveButton.disabled = false;
        saveButton.querySelector('span').textContent = 'Simpan Jadwal';
      }
    });
    await load();
  },
};

export default SchedulePage;
