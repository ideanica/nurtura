import RegisterPresenter from "./register-presenter.js";
import StepIndicator from "../components/StepIndicator.js";
import { checkUsername } from "../../data/api.js";
import "../../../styles/auth.css";

const eyeIcon = `<i class="fa-solid fa-eye eye-icon" aria-hidden="true"></i>`;

const RegisterPage = {
  render() {
    return `
      <section class="auth-page">
        <aside class="auth-brand-panel">
          <a class="auth-brand" href="#/register"><img src="/images/carenest-logo.svg" alt="Carenest - Child Growth Monitoring System" /></a>
          <div class="auth-brand-message"><span class="auth-kicker">Langkah 1 dari 3</span><h1>Mulai ruang kerja <em>Klinik Anak.</em></h1><p>Buat akun, lengkapi profil Klinik Anak, lalu Carenest siap digunakan untuk pemantauan pertumbuhan anak.</p></div>
          <div class="auth-brand-points" aria-hidden="true"><span>Akun tenaga klinik</span><span>Profil fasilitas</span><span>Mulai memantau</span></div>
          <div class="auth-orbit auth-orbit-one"></div><div class="auth-orbit auth-orbit-two"></div>
        </aside>
        <main class="auth-form-panel">
          <div class="auth-form-wrap">
            ${StepIndicator.render(1)}
            <div class="auth-form-heading"><span class="auth-kicker">Buat akun</span><h2>Registrasi Carenest</h2><p>Nama Klinik Anak digunakan sebagai identitas fasilitas. Username digunakan khusus untuk masuk ke akun.</p></div>
            <form id="registerForm" class="auth-form-card" novalidate>
              <label class="auth-field" for="namaKlinikAnak"><span>Nama Klinik Anak</span><input id="namaKlinikAnak" name="namaKlinikAnak" type="text" autocomplete="organization" maxlength="100" placeholder="Contoh: Klinik Anak Melati" required /></label>
              <label class="auth-field" for="username"><span>Username</span><input id="username" name="username" type="text" autocomplete="username" maxlength="100" placeholder="Contoh: klinikanakmelati" required /><small>Username ini yang digunakan saat login.</small><small id="usernameStatus" class="field-status" aria-live="polite"></small></label>
              <label class="auth-field" for="password"><span>Password</span><div class="password-wrapper"><input id="password" name="password" type="password" autocomplete="new-password" placeholder="Minimal 6 karakter" required /><button class="toggle-password" type="button" data-target="password" aria-label="Tampilkan password">${eyeIcon}</button></div></label>
              <label class="auth-field" for="confirmPassword"><span>Konfirmasi password</span><div class="password-wrapper"><input id="confirmPassword" name="confirmPassword" type="password" autocomplete="new-password" placeholder="Ulangi password" required /><button class="toggle-password" type="button" data-target="confirmPassword" aria-label="Tampilkan password">${eyeIcon}</button></div></label>
              <p id="registerError" class="auth-message" role="alert" aria-live="polite"></p>
              <button type="submit" id="submitBtn" class="auth-submit"><span>Buat akun</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
              <p class="auth-switch">Sudah punya akun? <a href="#/login">Masuk</a></p>
            </form>
          </div>
        </main>
      </section>`;
  },

  async afterRender() {
    const token = localStorage.getItem("token");
    const step1 = localStorage.getItem("step1_completed");
    if (token && step1 === "true") { window.location.hash = "/buat-klinik-anak"; return; }
    this.presenter = new RegisterPresenter({ view: this });
    document.querySelectorAll(".toggle-password").forEach((button) => button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.target);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      const iconEl = button.querySelector("i");
      if (iconEl) iconEl.className = `fa-solid ${show ? "fa-eye-slash" : "fa-eye"} eye-icon`;
      button.setAttribute("aria-label", show ? "Sembunyikan password" : "Tampilkan password");
    }));
    const form = document.getElementById("registerForm");
    const submitBtn = document.getElementById("submitBtn");
    const usernameInput = form.username;
    const usernameStatus = document.getElementById("usernameStatus");
    let usernameTimer;
    let usernameState = { checking: false, available: true, value: "" };
    const setUsernameStatus = (text, state = "") => {
      if (!usernameStatus) return;
      usernameStatus.textContent = text;
      usernameStatus.className = `field-status${state ? ` is-${state}` : ""}`;
    };
    const runUsernameCheck = async () => {
      const value = usernameInput.value.trim();
      if (!/^[a-zA-Z0-9._-]{3,100}$/.test(value)) { setUsernameStatus(""); return; }
      if (usernameState.checking && usernameState.value === value) return;
      if (usernameState.value === value && usernameState.available === false) return;
      usernameState = { checking: true, available: false, value };
      setUsernameStatus("Memeriksa ketersediaan username...", "loading");
      try {
        const result = await checkUsername(value);
        if (usernameInput.value.trim() !== value) return;
        usernameState = { checking: false, available: Boolean(result.available), value };
        if (result.available) setUsernameStatus("Username tersedia.", "success");
        else setUsernameStatus("Username sudah digunakan. Gunakan username lain.", "error");
      } catch {
        if (usernameInput.value.trim() !== value) return;
        usernameState = { checking: false, available: true, value };
        setUsernameStatus("");
      }
    };
    usernameInput.addEventListener("input", () => {
      clearTimeout(usernameTimer);
      const value = usernameInput.value.trim();
      usernameState = { checking: false, available: true, value };
      setUsernameStatus("");
      usernameTimer = setTimeout(runUsernameCheck, 450);
    });
    usernameInput.addEventListener("blur", () => {
      clearTimeout(usernameTimer);
      if (usernameInput.value.trim()) runUsernameCheck();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const namaKlinikAnak = form.namaKlinikAnak.value.trim();
      const username = form.username.value.trim();
      const password = form.password.value.trim();
      const confirmPassword = form.confirmPassword.value.trim();
      this.showError("");
      if (!namaKlinikAnak || !username || !password || !confirmPassword) { this.showError("Semua field wajib diisi."); return; }
      if (!/^[a-zA-Z0-9._-]{3,100}$/.test(username)) { this.showError("Username minimal 3 karakter dan hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda minus."); return; }
      if (password.length < 6) { this.showError("Password minimal 6 karakter."); return; }
      if (password !== confirmPassword) { this.showError("Password dan konfirmasi password tidak sama."); return; }
      clearTimeout(usernameTimer);
      usernameState = { checking: true, available: false, value: username };
      setUsernameStatus("Memeriksa ketersediaan username...", "loading");
      try {
        const availability = await checkUsername(username);
        if (!availability.available) {
          usernameState = { checking: false, available: false, value: username };
          setUsernameStatus("Username sudah digunakan. Gunakan username lain.", "error");
          this.showError("Username sudah digunakan. Gunakan username lain.");
          return;
        }
        usernameState = { checking: false, available: true, value: username };
        setUsernameStatus("Username tersedia.", "success");
      } catch {
        usernameState = { checking: false, available: true, value: username };
      }
      submitBtn.disabled = true; submitBtn.querySelector("span").textContent = "Mendaftarkan...";
      await this.presenter.handleRegister({ namaKlinikAnak, username, password });
      submitBtn.disabled = false; submitBtn.querySelector("span").textContent = "Buat akun";
    });
  },
  showError(message) { const el = document.getElementById("registerError"); if (!el) return; el.textContent = message; el.classList.toggle("is-error", Boolean(message)); el.classList.remove("is-success"); },
  showSuccess(message) { const el = document.getElementById("registerError"); if (!el) return; el.textContent = message; el.classList.toggle("is-success", Boolean(message)); el.classList.remove("is-error"); },
};

export default RegisterPage;
