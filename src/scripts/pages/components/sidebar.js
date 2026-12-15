import "../../../styles/sidebar.css";

const icon = (name) => {
  const icons = {
    dashboard: 'fa-chart-pie',
    children: 'fa-children',
    schedule: 'fa-calendar-days',
    immunization: 'fa-syringe',
    report: 'fa-chart-column',
    profile: 'fa-hospital-user',
    logout: 'fa-arrow-right-from-bracket',
  };
  return `<i class="fa-solid ${icons[name] || 'fa-circle'} nav-icon" aria-hidden="true"></i>`;
};

const Sidebar = {
  render() {
    const active = window.location.hash || "#/dashboard";
    const item = (href, label, iconName) => `<li><a href="${href}" class="${active === href ? "active" : ""}">${icon(iconName)}<span>${label}</span></a></li>`;
    return `
      <div class="overlay" id="overlay"></div>
      <nav class="sidebar" id="sidebar" aria-label="Navigasi utama">
        <a class="sidebar-brand" href="#/dashboard" aria-label="Carenest Dashboard">
          <img src="/images/carenest-logo.svg" alt="Carenest - Child Growth Monitoring System" />
        </a>
        <div class="sidebar-separator"></div>
        <div class="nav-section-label">Menu</div>
        <ul class="nav-links">
          ${item("#/dashboard", "Dashboard", "dashboard")}
          ${item("#/anak", "Data Anak", "children")}
          ${item("#/jadwal", "Jadwal Kegiatan", "schedule")}
          ${item("#/imunisasi", "Imunisasi", "immunization")}
          ${item("#/kelola-vaksin", "Kelola Vaksin", "immunization")}
          ${item("#/report", "Laporan", "report")}
          <li class="nav-divider" aria-hidden="true"></li>
          ${item("#/profile-klinik-anak", "Profil Klinik Anak", "profile")}
          <li class="nav-spacer"></li>
          <li><a href="#" id="logoutBtn" class="logout-link">${icon("logout")}<span>Keluar</span></a></li>
        </ul>
        <div class="sidebar-footer">
          <span class="status-dot"></span>
          <span><strong>Klinik Anak Workspace</strong><small>Sistem aktif</small></span>
        </div>
      </nav>`;
  },
  afterRender() {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("overlay");
    const toggle = document.getElementById("mobile-nav-toggle");
    const close = () => {
      sidebar?.classList.remove("open");
      overlay?.classList.remove("show");
      toggle?.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    };
    const open = () => {
      sidebar?.classList.add("open");
      overlay?.classList.add("show");
      toggle?.setAttribute("aria-expanded", "true");
      document.body.classList.add("nav-open");
    };
    document.getElementById("logoutBtn")?.addEventListener("click", (event) => {
      event.preventDefault();
      ["token", "step1_completed", "step2_completed", "step3_completed"].forEach((key) => localStorage.removeItem(key));
      window.location.hash = "/login";
      location.reload();
    });
    sidebar?.querySelectorAll("a:not(#logoutBtn)").forEach((anchor) => anchor.addEventListener("click", close));
    toggle?.addEventListener("click", (event) => {
      event.stopPropagation();
      sidebar?.classList.contains("open") ? close() : open();
    });
    overlay?.addEventListener("click", close);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar?.classList.contains("open")) close();
    });
  },
};

export default Sidebar;
