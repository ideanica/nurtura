import { register, login } from "../../data/api.js";

export default class RegisterPresenter {
  constructor({ view }) {
    this.view = view;
  }

  async handleRegister({ namaKlinikAnak, username, password }) {
    try {
      // 1. Buat akun menggunakan username sebagai kredensial login.
      await register({ username, password });

      // 2. Login otomatis setelah registrasi berhasil.
      const loginResult = await login({ username, password });
      const { token, username: userNameFromAPI } = loginResult.loginResult;

      // 3. Simpan autentikasi dan nama Klinik Anak sementara untuk langkah profil.
      localStorage.setItem("token", token);
      localStorage.setItem("username", userNameFromAPI);
      localStorage.setItem("pending_klinik_anak_name", namaKlinikAnak);
      localStorage.setItem("step1_completed", "true");

      // 4. Lanjutkan ke pengisian profil Klinik Anak.
      window.location.hash = "/buat-klinik-anak";
    } catch (error) {
      const message = error?.message || "Registrasi gagal. Silakan coba lagi.";
      this.view.showError(message);
    }
  }
}
