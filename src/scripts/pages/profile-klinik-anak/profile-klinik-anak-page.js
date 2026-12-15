import ProfileKlinikAnakPresenter from "./profile-klinik-anak-presenter";
import "../../../styles/profile-klinik-anak.css";

const escapeHtml = (value = "") => String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
const initialOf = (name = "") => (String(name || "P").trim().charAt(0) || "P").toUpperCase();

const ProfileKlinikAnakPage = {
  async render() {
    return `<section class="profile-klinik-anak page-shell"><div id="profileKlinikAnakContainer" class="profile-workspace" aria-live="polite"><div class="profile-loading"><span class="profile-spinner"></span><div><strong>Memuat profil Klinik Anak</strong><small>Menyiapkan informasi profil…</small></div></div></div></section>`;
  },

  async afterRender() { await ProfileKlinikAnakPresenter.init(this); },

  renderProfile({ nama_klinik_anak, username, alamat, desa_kelurahan, deskripsi }) {
    const container = document.getElementById("profileKlinikAnakContainer");
    const name = escapeHtml(nama_klinik_anak || "Klinik Anak");
    const fullAddress = [alamat, desa_kelurahan].filter(Boolean).join(", ");
    const data = { nama_klinik_anak, username, alamat, desa_kelurahan, deskripsi };
    container.innerHTML = `
      <div class="page-heading profile-heading">
        <div><h1>Profil Klinik Anak</h1><p>Identitas fasilitas dan akun.</p></div>
        <button id="editProfileBtn" class="btn-primary profile-edit-btn" type="button"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i> Edit profil</button>
      </div>
      <article class="profile-card">
        <div class="profile-hero">
          <div class="klinik-anak-photo klinik-anak-monogram" aria-hidden="true">${escapeHtml(initialOf(nama_klinik_anak))}</div>
          <div class="profile-identity"><span class="profile-status"><i></i> Profil aktif</span><h2>${name}</h2><p>${escapeHtml(fullAddress || "Alamat belum ditambahkan")}</p></div>
        </div>
        <div class="profile-details">
          <div class="profile-detail"><span>Nama Klinik Anak</span><strong>${name}</strong></div>
          <div class="profile-detail"><span>Username akun</span><strong>${escapeHtml(username || "-")}</strong></div>
          <div class="profile-detail"><span>Alamat</span><strong>${escapeHtml(alamat || "-")}</strong></div>
          <div class="profile-detail"><span>Desa / Kelurahan</span><strong>${escapeHtml(desa_kelurahan || "Belum diisi")}</strong></div>
          <div class="profile-detail profile-detail-wide"><span>Deskripsi</span><p>${escapeHtml(deskripsi || "Belum ada deskripsi Klinik Anak.")}</p></div>
        </div>
      </article>
      ${this._editDialog(data)}
    `;

    const dialog = document.getElementById("editProfileDialog");
    const form = document.getElementById("profileEditForm");
    const description = document.getElementById("deskripsi");
    description?.addEventListener("input", () => {
      const count = document.getElementById("descriptionCount");
      if (count) count.textContent = description.value.length;
    });
    document.getElementById("editProfileBtn")?.addEventListener("click", () => dialog?.showModal());
    document.getElementById("closeEditProfile")?.addEventListener("click", () => dialog?.close());
    document.getElementById("cancelEditProfile")?.addEventListener("click", () => dialog?.close());
    form?.addEventListener("submit", (event) => this._submitForm(event, true));
  },

  renderCreateForm() { this._renderCreateForm(); },

  _editDialog(data = {}) {
    return `<dialog id="editProfileDialog" class="editor-dialog" aria-labelledby="editProfileTitle">
      <form id="profileEditForm" class="dialog-form" novalidate>
        <div class="dialog-heading">
          <div><h2 id="editProfileTitle">Edit Profil Klinik Anak</h2><p>Perbarui identitas fasilitas.</p></div>
          <button type="button" class="dialog-x" id="closeEditProfile" aria-label="Tutup"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
        </div>
        <div class="dialog-grid">
          ${data.username ? `<label class="dialog-field dialog-wide"><span>Username akun</span><input value="${escapeHtml(data.username)}" disabled aria-describedby="usernameHint" /><small id="usernameHint" class="profile-field-hint">Username login dikelola sebagai data akun dan tidak diubah dari profil fasilitas.</small></label>` : ""}
          <label class="dialog-field dialog-wide"><span>Nama Klinik Anak *</span><input id="namaKlinikAnak" maxlength="100" value="${escapeHtml(data.nama_klinik_anak || "")}" placeholder="Contoh: Klinik Anak Melati" required /></label>
          <label class="dialog-field"><span>Alamat *</span><input id="alamat" maxlength="220" value="${escapeHtml(data.alamat || "")}" placeholder="Contoh: Jl. Kesehatan No. 1" required /></label>
          <label class="dialog-field"><span>Desa / Kelurahan *</span><input id="desaKelurahan" maxlength="150" value="${escapeHtml(data.desa_kelurahan || "")}" placeholder="Contoh: Sukamaju" required /></label>
          <label class="dialog-field dialog-wide"><span>Deskripsi *</span><textarea id="deskripsi" maxlength="700" placeholder="Ceritaka secara singkat layanan Klinik Anak" required>${escapeHtml(data.deskripsi || "")}</textarea><small class="character-hint"><b id="descriptionCount">${String(data.deskripsi || "").length}</b>/700 karakter</small></label>
        </div>
        <p id="profileMessage" class="dialog-message" role="status" aria-live="polite"></p>
        <div class="dialog-actions">
          <button type="button" id="cancelEditProfile" class="btn-secondary">Batal</button>
          <button type="submit" id="saveProfileBtn" class="btn-primary save-action"><span>Simpan perubahan</span></button>
        </div>
      </form>
    </dialog>`;
  },

  _renderCreateForm() {
    const container = document.getElementById("profileKlinikAnakContainer");
    container.innerHTML = `
      <div class="page-heading profile-heading">
        <div><h1>Buat Profil Klinik Anak</h1><p>Lengkapi profil agar dashboard siap digunakan.</p></div>
      </div>
      <form id="profileEditorForm" class="profile-editor" novalidate>
        <section class="profile-form-section">
          <div class="section-copy"><h2>Informasi utama</h2><p>Data ini akan tampil sebagai identitas fasilitas.</p></div>
          <div class="profile-fields">
            <label>Nama Klinik Anak <span>*</span><input id="namaKlinikAnak" maxlength="100" placeholder="Contoh: Klinik Anak Melati" required /></label>
            <label>Alamat <span>*</span><input id="alamat" maxlength="220" placeholder="Contoh: Jl. Kesehatan No. 1" required /></label>
            <label>Desa / Kelurahan <span>*</span><input id="desaKelurahan" maxlength="150" placeholder="Contoh: Sukamaju" required /></label>
            <label>Deskripsi <span>*</span><textarea id="deskripsi" maxlength="700" placeholder="Ceritaka secara singkat layanan Klinik Anak" required></textarea><small class="character-hint"><b id="descriptionCount">0</b>/700 karakter</small></label>
          </div>
        </section>
        <div class="profile-form-actions">
          <p id="profileMessage" class="form-message" role="status" aria-live="polite"></p>
          <button type="submit" id="saveProfileBtn" class="btn-primary"><span>Simpan profil</span></button>
        </div>
      </form>`;

    const form = document.getElementById("profileEditorForm");
    const description = document.getElementById("deskripsi");
    description?.addEventListener("input", () => {
      const count = document.getElementById("descriptionCount");
      if (count) count.textContent = description.value.length;
    });
    form?.addEventListener("submit", (event) => this._submitForm(event, false));
  },

  async _submitForm(event, isEdit) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = document.getElementById("profileMessage");
    const button = document.getElementById("saveProfileBtn");
    const label = button?.querySelector("span") || button;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const profileData = {
      nama_klinik_anak: document.getElementById("namaKlinikAnak").value.trim(),
      alamat: document.getElementById("alamat").value.trim(),
      desa_kelurahan: document.getElementById("desaKelurahan").value.trim(),
      deskripsi: document.getElementById("deskripsi").value.trim(),
    };
    button.disabled = true;
    if (label) label.textContent = "Menyimpan…";
    message.className = isEdit ? "dialog-message" : "form-message";
    message.textContent = "";
    try {
      if (isEdit) await ProfileKlinikAnakPresenter.updateProfile(profileData);
      else await ProfileKlinikAnakPresenter.saveProfile(profileData);
    } catch (error) {
      button.disabled = false;
      if (label) label.textContent = isEdit ? "Simpan perubahan" : "Simpan profil";
      message.className = isEdit ? "dialog-message" : "form-message is-error";
      message.textContent = error.message || "Profil gagal disimpan. Coba lagi.";
    }
  },
};

export default ProfileKlinikAnakPage;