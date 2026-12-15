import '../../../styles/report.css';
import { getSchedules, createSchedule, deleteSchedule } from '../../data/scheduleApi.js';

const esc = (v = '') => String(v ?? '').replace(/[&<>'\"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[c]));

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
        </div>
        <section class="form-card">
          <div class="form-card-heading">
            <h3>Tambah Jadwal</h3>
            <p>Isi detail kegiatan Posyandu yang akan datang.</p>
          </div>
          <form id="scheduleForm" class="record-form">
            <input type="date" id="schTanggal" required />
            <input type="time" id="schMulai" />
            <select id="schJenis">
              <option>Posyandu rutin</option><option>Imunisasi</option><option>PMT</option><option>Penyuluhan</option><option>Kunjungan rumah</option>
            </select>
            <input type="text" id="schJudul" placeholder="Judul" />
            <input type="text" id="schLokasi" placeholder="Lokasi" />
            <button type="submit" class="btn-primary">Simpan</button>
          </form>
        </section>
        <div class="table-container responsive-table-wrap">
          <table class="report-table responsive-data-table">
            <thead><tr><th>Tanggal</th><th>Jenis</th><th>Judul</th><th>Lokasi</th><th>Aksi</th></tr></thead>
            <tbody id="scheduleBody"><tr class="table-state"><td colspan="5">Memuat...</td></tr></tbody>
          </table>
        </div>
      </main>`;
  },
  async afterRender() {
    const token = localStorage.getItem('token');
    const tbody = document.getElementById('scheduleBody');
    const form = document.getElementById('scheduleForm');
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
            <td data-label="Aksi"><button class="btn-delete" data-id="${esc(String(s.id))}">Hapus</button></td>
          </tr>`).join('');
        tbody.querySelectorAll('.btn-delete').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!confirm('Hapus jadwal ini?')) return;
            await deleteSchedule(token, btn.dataset.id);
            await load();
          });
        });
      } catch (e) {
        tbody.innerHTML = `<tr class="table-state"><td colspan="5">${esc(e.message)}</td></tr>`;
      }
    };
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try {
        await createSchedule(token, {
          tanggal: document.getElementById('schTanggal').value,
          waktu_mulai: document.getElementById('schMulai').value || null,
          jenis: document.getElementById('schJenis').value,
          judul: document.getElementById('schJudul').value,
          lokasi: document.getElementById('schLokasi').value,
        });
        form.reset();
        await load();
      } catch (e) { alert(e.message); }
    });
    await load();
  },
};

export default SchedulePage;