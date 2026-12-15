import LoginPage from "../pages/login/login-page";
import RegisterPage from "../pages/register/register-page";
import HomePage from "../pages/home/home-page";
import DashboardPage from "../pages/dashboard/dashboard-page.js";
import AnakPage from "../pages/anak/anak-page.js";
import TambahAnakPage from "../pages/add-anak/tambah-anak-page.js";
import DetailAnakPage from "../pages/detail/detail-anak-page.js";
import ReportPage from "../pages/report/report-page.js"; // ✅ Tambahkan ini
import RiwayatPage from "../pages/riwayat-pemeriksaan-anak/RiwayatPage.js";
import ProfileKlinikAnakPage from "../pages/profile-klinik-anak/profile-klinik-anak-page.js";
import SchedulePage from "../pages/schedule/schedule-page.js";
import ImmunizationPage from "../pages/immunization/immunization-page.js";
import WelcomePage from "../pages/welcome/welcome-page.js";
import CreateProfileKlinikAnakPage from "../pages/create-profile-klinik-anak/create-profile-klinik-anak-page.js";
import ManageVaccinesPage from "../pages/manage-vaccines/manage-vaccines-page.js";

const routes = {
  "/login": LoginPage,
  "/register": RegisterPage,
  "/dashboard": DashboardPage, // ⬅️ Tambahan ini
  "/report": ReportPage, // ✅ Tambahkan ini
  "/": HomePage,
  "/anak": AnakPage, // ✅ Tambahkan ini
  "/tambah-anak": TambahAnakPage, // ✅ Tambahkan ini
  "/detail-anak": DetailAnakPage,
  "/riwayat": RiwayatPage, // ✅ Tambahkan ini
  "/profile-klinik-anak": ProfileKlinikAnakPage,
  "/jadwal": SchedulePage,
  "/imunisasi": ImmunizationPage,
  "/welcome": WelcomePage,
  "/buat-klinik-anak": CreateProfileKlinikAnakPage, // ✅ Tambahkan ini
  "/kelola-vaksin": ManageVaccinesPage, // ✅ Tambahkan ini
};

export default routes;
