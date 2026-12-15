import '../../../styles/report.css';
import { getVaccines, createVaccine, updateVaccine, deleteVaccine } from '../../data/immunizationApi.js';

const esc = (v = '') => String(v ?? '').replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const formatAktif = (value) => value === true ? 'Aktif' : value === false ? 'Nonaktif' : '—';

const ManageVaccinesPage = {
  async render() {
    if (!localStorage.getItem('token')) { window.location.hash = '/login'; return ''; }
    return `
      <main class="main-content page-shell">
        <div class="page-heading">
          <div class="page-heading-copy">
            <h1>Jenis Imunisasi</h1>
            <p>Kelola daftar vaksin yang tersedia</p>
          </div>
          <div class="page-heading-actions">
            <button id="addVaccineBtn" class="btn-primary" type="button"><i class="fa-solid fa-plus" aria-hidden="true"></i> Tambah</button>
          </div>
        </div>

        <div class="table-container responsive-table-wrap">
          <table class="report-table responsive-data-table">
            <thead>
              <tr>
                <th>Nama Vaksin</th>
                <th>Kode</th>
                <th>Usia Bulan</th>
                <th>Dosis ke</th>
                <th>Aktif</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="vaccineBody">
              ${(function() { return ''; })()}
            </tbody>
          </table>
        </div>

        <dialog id="vaccineDialog" class="editor-dialog" aria-labelledby="vaccineDialogTitle">
          <form id="vaccineForm" class="dialog-form" novalidate>
            <div class="dialog-heading">
              <div><h2 id="vaccineDialogTitle">Tambah Vaksin Baru</h2><p>Isi data vaksin untuk dipakai dalam pencatatan imunisasi.</p></div>
              <button type="button" class="dialog-x" id="closeVaccineDialog" aria-label="Tutup"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
            </div>
            <div class="dialog-grid">
              <label class="dialog-field" for="vaccineNama"><span>Nama Vaksin *</span><input type="text" id="vaccineNama" name="nama" required /></label>
              <label class="dialog-field" for="vaccineCode"><span>Kode *</span><input type="text" id="vaccineCode" name="code" required maxlength="60" /></label>
              <label class="dialog-field" for="vaccineUsia"><span>Usia Bulan *</span><input type="number" id="vaccineUsia" name="usia_bulan" min="0" required /></label>
              <label class="dialog-field" for="vaccineDosis"><span>Dosis ke *</span><input type="number" id="vaccineDosis" name="dosis_ke" min="1" required value="1" /></label>
              <label class="dialog-field" for="vaccineAktif"><span>Aktif *</span><input type="checkbox" id="vaccineAktif" name="aktif" checked /></label>
            </div>
            <p id="vaccineMessage" class="dialog-message" role="alert" aria-live="polite"></p>
            <div class="dialog-actions">
              <button type="button" class="btn-secondary" id="cancelVaccineDialog">Batal</button>
              <button type="submit" class="btn-primary save-action" id="saveVaccineBtn"><span>Simpan</span></button>
            </div>
          </form>
        </dialog>

        <dialog id="detailVaccineDialog" class="editor-dialog" aria-labelledby="detailVaccineDialogTitle">
          <form id="detailVaccineForm" class="dialog-form" novalidate>
            <div class="dialog-heading">
              <div><h2 id="detailVaccineDialogTitle">Detail Vaksin</h2><p>Informasi lengkap vaksin ini.</p></div>
              <button type="button" class="dialog-x" id="closeDetailVaccineDialog" aria-label="Tutup"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
            </div>
            <div class="dialog-grid">
              <input type="hidden" id="detailVaccineId" name="id" />
              <label class="dialog-field" for="detailVaccineNama"><span>Nama Vaksin *</span><input type="text" id="detailVaccineNama" name="nama" required readonly /></label>
              <label class="dialog-field" for="detailVaccineCode"><span>Kode *</span><input type="text" id="detailVaccineCode" name="code" required maxlength="60" readonly /></label>
              <label class="dialog-field" for="detailVaccineUsia"><span>Usia Bulan *</span><input type="number" id="detailVaccineUsia" name="usia_bulan" min="0" required readonly /></label>
              <label class="dialog-field" for="detailVaccineDosis"><span>Dosis ke *</span><input type="number" id="detailVaccineDosis" name="dosis_ke" min="1" required readonly value="1" /></label>
              <label class="dialog-field" for="detailVaccineAktif"><span>Aktif *</span><input type="checkbox" id="detailVaccineAktif" name="aktif" readonly /></label>
            </div>
            <p id="detailVaccineMessage" class="dialog-message" role="alert" aria-live="polite"></p>
            <div class="dialog-actions">
              <button type="button" class="btn-secondary" id="cancelDetailVaccineDialog">Tutup</button>
            </div>
          </form>
        </dialog>
      </main>
    `;
  },

  async afterRender() {
    const token = localStorage.getItem('token');
    const vaccineBody = document.getElementById('vaccineBody');
    const form = document.getElementById('vaccineForm');
    const msg = document.getElementById('vaccineMessage');
    const saveBtn = document.getElementById('saveVaccineBtn');
    const dialog = document.getElementById('vaccineDialog');
    const detailDialog = document.getElementById('detailVaccineDialog');

    // Load vaccines from server (all including inactive)
    let vaccines = [];
    try {
      const response = await fetch(`${location.origin}/api/vaccines?includeInactive=true`, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        msg.textContent = data.message || 'Gagal mengambil daftar vaksin';
        msg.className = 'dialog-message';
      }
    } catch (e) {
      // ignore - render empty state later
    }

    const renderVaccines = (list) => {
      vaccineBody.innerHTML = list.map((v) => `
        <tr>
          <td data-label="Nama Vaksin">${esc(v.nama || '-')}</td>
          <td data-label="Kode">${esc(v.code || '-')}</td>
          <td data-label="Usia Bulan">${esc(v.usia_bulan || '-')}</td>
          <td data-label="Dosis ke">${esc(v.dosis_ke || '-')}</td>
          <td data-label="Aktif"><span style="font-weight:600;color:#16a34a;">${formatAktif(v.aktif)}</span></td>
          <td data-label="Aksi">
            <button class="btn-small action-btn" data-action="detail" data-id="${v.id}" data-nama="${esc(v.nama || '')}" data-code="${esc(v.code || '')}" data-usia="${v.usia_bulan || 0}" data-dosis="${v.dosis_ke || 1}" data-aktif="${v.aktif !== false}" title="Detail">ℹ️</button>
            <button class="btn-small action-btn" data-action="edit" data-id="${v.id}" data-nama="${esc(v.nama || '')}" data-code="${esc(v.code || '')}" data-usia="${v.usia_bulan || 0}" data-dosis="${v.dosis_ke || 1}" data-aktif="${v.aktif !== false}" title="Edit">✏️</button>
            <button class="btn-small action-btn" data-action="toggle" data-id="${v.id}" data-aktif-atual="${v.aktif !== false}" title="Nonaktifkan/Aktifkan">${v.aktif !== false ? 'Nonaktifkan' : 'Aktifkan'}</button>
            <button class="btn-small action-btn danger" data-action="hapus" data-id="${v.id}" title="Hapus">🗑️</button>
          </td>
        </tr>
      `).join('');
      if (!list.length) vaccineBody.innerHTML = '<tr class="table-state"><td colspan="6">Tidak ada data vaksin</td></tr>';
    };

    await renderVaccines(vaccines);

    // Event delegation on tbody
    vaccineBody.addEventListener('click', async (e) => {
      const btn = e.target.closest('button.action-btn');
      if (!btn) return;

      const id = parseInt(btn.dataset.id);
      const action = btn.dataset.action;

      if (action === 'detail') {
        const v = vaccines.find(v => v.id === id);
        if (!v) return;
        document.getElementById('detailVaccineId').value = v.id;
        document.getElementById('detailVaccineNama').value = v.nama || '';
        document.getElementById('detailVaccineCode').value = v.code || '';
        document.getElementById('detailVaccineUsia').value = v.usia_bulan || 0;
        document.getElementById('detailVaccineDosis').value = v.dosis_ke || 1;
        document.getElementById('detailVaccineAktif').checked = v.aktif !== false;
        document.getElementById('detailVaccineDialogTitle').textContent = 'Detail Vaksin';
        detailDialog.showModal();
        return;
      }

      if (action === 'edit') {
        const v = vaccines.find(v => v.id === id);
        if (!v) return;
        document.getElementById('vaccineDialogTitle').textContent = 'Edit Vaksin';
        document.getElementById('vaccineNama').value = v.nama || '';
        document.getElementById('vaccineCode').value = v.code || '';
        document.getElementById('vaccineUsia').value = v.usia_bulan || 0;
        document.getElementById('vaccineDosis').value = v.dosis_ke || 1;
        document.getElementById('vaccineAktif').checked = v.aktif !== false;
        document.getElementById('saveVaccineBtn').textContent = 'Update';
        dialog.dataset.id = String(v.id);
        dialog.showModal();
        return;
      }

      if (action === 'toggle') {
        const currentAktif = btn.dataset.aktifAtual === 'true';
        try {
          const response = await fetch(`${location.origin}/api/vaccines/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ aktif: !currentAktif })
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Gagal mengubah status');
          msg.textContent = result.message || 'Status berhasil diubah';
          msg.className = 'dialog-message success';
          // Reload vaccines
          const refreshed = await (await fetch(`${location.origin}/api/vaccines?includeInactive=true`, { headers: { Authorization: `Bearer ${token}` } })).json();
          vaccines = refreshed.data || [];
          await renderVaccines(vaccines);
        } catch (e) {
          msg.textContent = e.message || 'Gagal mengubah status. Coba lagi.';
        }
        return;
      }

      if (action === 'hapus') {
        if (!confirm('Yakin menghapus vaksin ini?')) return;
        try {
          const response = await fetch(`${location.origin}/api/vaccines/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Gagal menghapus vaksin');
          msg.textContent = result.message || 'Vaksin berhasil dihapus';
          msg.className = 'dialog-message success';
          vaccines = vaccines.filter(v => v.id !== id);
          await renderVaccines(vaccines);
        } catch (e) {
          msg.textContent = e.message || 'Gagal menghapus vaksin. Coba lagi.';
        }
      }
    });

    // Tambah vaksin
    document.getElementById('addVaccineBtn').addEventListener('click', () => {
      document.getElementById('vaccineDialogTitle').textContent = 'Tambah Vaksin Baru';
      form.reset();
      document.getElementById('saveVaccineBtn').textContent = 'Simpan';
      delete dialog.dataset.id;
      dialog.showModal();
    });

    document.getElementById('closeVaccineDialog').addEventListener('click', () => dialog.close());
    document.getElementById('cancelVaccineDialog').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.textContent = '';
      msg.className = 'dialog-message';
      if (!form.checkValidity()) { form.reportValidity(); return; }
      saveBtn.disabled = true;
      saveBtn.textContent = 'Menyimpan...';
      const isEdit = document.getElementById('vaccineDialogTitle').textContent === 'Edit Vaksin';
      const id = isEdit ? parseInt(document.getElementById('vaccineDialog').dataset.id || '0') : null;
      try {
        const body = {
          nama: document.getElementById('vaccineNama').value.trim(),
          code: document.getElementById('vaccineCode').value.trim(),
          usia_bulan: parseInt(document.getElementById('vaccineUsia').value),
          dosis_ke: parseInt(document.getElementById('vaccineDosis').value),
          aktif: document.getElementById('vaccineAktif').checked
        };
        let result;
        if (isEdit && id) {
          result = await updateVaccine(token, id, body);
        } else {
          result = await createVaccine(token, body);
        }
        if (!result.ok) throw new Error(result.message || 'Gagal menyimpan vaksin');
        msg.textContent = result.message || (isEdit ? 'Vaksin berhasil diperbarui' : 'Vaksin berhasil disimpan');
        msg.className = 'dialog-message success';
        dialog.close();
        // Reload list from server
        const refreshed = await (await fetch(`${location.origin}/api/vaccines?includeInactive=true`, { headers: { Authorization: `Bearer ${token}` } })).json();
        vaccines = refreshed.data || [];
        await renderVaccines(vaccines);
      } catch (e) {
        msg.textContent = e.message || 'Gagal menyimpan vaksin. Coba lagi.';
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = isEdit ? 'Update' : 'Simpan';
      }
    });

    // Detail dialog close
    document.getElementById('closeDetailVaccineDialog').addEventListener('click', () => detailDialog.close());
    document.getElementById('cancelDetailVaccineDialog').addEventListener('click', () => detailDialog.close());
    detailDialog.addEventListener('click', (e) => { if (e.target === detailDialog) detailDialog.close(); });
  }
};

export default ManageVaccinesPage;