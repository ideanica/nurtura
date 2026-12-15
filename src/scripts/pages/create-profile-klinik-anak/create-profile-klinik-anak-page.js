import StepIndicator from "../components/StepIndicator.js";
import { createProfile } from "../../data/profileApi.js";
import "../../../styles/auth.css";

const CreateProfilePage = {
  render() {
    return `
      <section class="auth-page">
        <aside class="auth-brand-panel">
          <a class="auth-brand" href="#/buat-klinik-anak"><img src="/images/carenest-logo.svg" alt="Carenest - Child Growth Monitoring System" /></a>
          <div class="auth-brand-message"><span class="auth-kicker">Langkah 2 dari 3</span><h1>Kenalkan <em>Klinik Anak</em> Anda.</h1><p>Profil ini menjadi identitas ruang kerja dan membantu setiap data anak tersusun dalam konteks fasilitas yang tepat.</p></div>
          <div class="auth-brand-points" aria-hidden="true"><span>Identitas jelas</span><span>Data fasilitas</span><span>Siap digunakan</span></div>
          <div class="auth-orbit auth-orbit-one"></div><div class="auth-orbit auth-orbit-two"></div>
        </aside>
        <main class="auth-form-panel auth-form-panel-scroll">
          <div class="auth-form-wrap auth-form-wrap-wide">
            ${StepIndicator.render(2)}
            <div class="auth-form-heading"><span class="auth-kicker">Profil fasilitas</span><h2>Buat Profil Klinik Anak</h2><p>Lengkapi informasi utama. Semuanya masih bisa diperbarui nanti.</p></div>
            <form id="profileForm" class="auth-form-card profile-onboarding-form" novalidate>
              <label class="auth-field" for="namaKlinikAnak"><span>Nama Klinik Anak</span><input id="namaKlinikAnak" name="namaKlinikAnak" type="text" placeholder="Contoh: Klinik Anak Melati" required /></label>
              <div class="auth-field-grid"><label class="auth-field" for="alamat"><span>Alamat</span><input id="alamat" name="alamat" type="text" placeholder="Jl. Kesehatan No. 1" required /></label><label class="auth-field" for="desa"><span>Desa / Kelurahan</span><input id="desa" name="desa" type="text" placeholder="Contoh: Sukamaju" required /></label></div>
              <label class="auth-field" for="deskripsi"><span>Deskripsi singkat</span><textarea id="deskripsi" name="deskripsi" placeholder="Jelaskan layanan atau jadwal Klinik Anak secara singkat" required></textarea></label>
              <p id="profileError" class="auth-message" role="alert" aria-live="polite"></p>
              <button type="submit" id="submitProfileButton" class="auth-submit"><span>Simpan dan lanjutkan</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
              <div id="loadingSpinner" class="spinner" hidden></div>
            </form>
          </div>
        </main>
      </section>`;
  },

  async afterRender() {
    const token = localStorage.getItem("token");
    const step2Completed = localStorage.getItem("step2_completed");
    if (!token) { window.location.hash = "/login"; return; }
    if (step2Completed === "true") { window.location.hash = "/welcome"; return; }

    const form = document.getElementById("profileForm");
    const submitProfileButton = document.getElementById("submitProfileButton");
    const loadingSpinner = document.getElementById("loadingSpinner");
    const profileError = document.getElementById("profileError");
    const pendingName = localStorage.getItem("pending_klinik_anak_name")?.trim();
    const klinikAnakNameInput = document.getElementById("namaKlinikAnak");
    if (pendingName && klinikAnakNameInput && !klinikAnakNameInput.value) {
      klinikAnakNameInput.value = pendingName;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      profileError.textContent = "";
      profileError.classList.remove("is-error");
      if (!form.checkValidity()) { form.reportValidity(); return; }
      submitProfileButton.disabled = true;
      submitProfileButton.querySelector("span").textContent = "Menyimpan...";
      loadingSpinner.hidden = false;
      try {
        await createProfile(token, {
          nama_klinik_anak: form.namaKlinikAnak.value.trim(),
          alamat: form.alamat.value.trim(),
          desa_kelurahan: form.desa.value.trim(),
          deskripsi: form.deskripsi.value.trim(),
        });
        localStorage.setItem("step2_completed", "true");
        window.location.hash = "/welcome";
      } catch (error) {
        profileError.textContent = `Terjadi kesalahan: ${error.message}`;
        profileError.classList.add("is-error");
        submitProfileButton.disabled = false;
        submitProfileButton.querySelector("span").textContent = "Simpan dan lanjutkan";
        loadingSpinner.hidden = true;
      }
    });
  },
};

export default CreateProfilePage;
