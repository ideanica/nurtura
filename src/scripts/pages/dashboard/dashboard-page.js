// src/scripts/pages/dashboard/dashboard-page.js

import "../../../styles/dashboard.css";
import "../../../styles/dashboard-responsive.css";
import getStatistik from "../../data/statistikApi.js";
import getStatusAnak from "../../data/statusAnakApi.js";
import getDashboardSummary from "../../data/dashboardApi.js";
import Chart from "chart.js/auto";
import { getOverdueImmunizations } from "../../data/immunizationApi.js";

let chartInstance = null;
let tahunAktif = "All";

const labelOrder = ["Normal", "Stunted", "Severely Stunted"];

const labelMappingAPI = {
  Normal: ["Normal"],
  Stunted: ["Stunted", "Stunting"],
  "Severely Stunted": ["Severely Stunted", "Berpotensi Stunting"],
};

// Tanggal kalender dari API berbentuk "YYYY-MM-DD". Parse sebagai tanggal lokal
// agar tidak bergeser satu hari pada zona waktu tertentu.
const parseDateOnly = (value) => {
  if (!value) return null;
  const raw = String(value).trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const DashboardPage = {
  async render() {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.hash = "/login";
      return "";
    }

    return `
      <section class="dashboard-page page-shell">
        <div class="dashboard-shell">
          <div class="dashboard-heading">
            <div class="dashboard-heading-copy">
              <p class="eyebrow">Child Growth Monitoring System</p>
              <h1>Pemantauan pertumbuhan</h1>
              <p class="dashboard-subtitle">Lihat kondisi anak secara ringkas, jelas, dan mudah ditindaklanjuti.</p>
            </div>
            <div class="tahun-select-container">
              <label for="tahun-select">Periode</label>
              <select id="tahun-select"></select>
            </div>
          </div>

          <section class="dashboard-hero" aria-label="Carenest overview">
            <div class="dashboard-hero-copy">
              <span class="hero-label">Carenest</span>
              <h2>Tumbuh sehat, <em>dipantau dengan sederhana.</em></h2>
              <p>Pantau status gizi dan perkembangan anak tanpa harus membaca terlalu banyak informasi sekaligus.</p>
              <div class="hero-actions">
                <a class="hero-primary" href="#/tambah-anak">Tambah Data Anak</a>
                <a class="hero-secondary" href="#/anak">Lihat Data Anak</a>
              </div>
            </div>
            <div class="dashboard-hero-note">
              <span class="note-dot"></span>
              <small>Ringkas dan terarah</small>
              <strong>3 kategori status gizi</strong>
              <p>Klik kartu status untuk melihat daftar anak pada kategori tersebut.</p>
            </div>
          </section>

          <div class="dashboard-section-heading">
            <div>
              <span>Ringkasan</span>
              <h2>Status gizi anak</h2>
            </div>
            <p>Data mengikuti tanggal pemeriksaan terakhir pada periode yang dipilih.</p>
          </div>

          <div class="summary-boxes">
            ${labelOrder.map((label) => `
              <button type="button" class="summary-box" data-status="${label}">
                <span class="summary-copy">
                  <small>${getLabelDisplay(label)}</small>
                  <strong id="${getSpanId(label)}">...</strong>
                  <span class="summary-caption">anak</span>
                </span>
                <span class="summary-arrow" aria-hidden="true">↗</span>
              </button>`).join("")}
          </div>

          <section class="dashboard-insights" aria-label="Tindak lanjut">
            <a class="insight-card insight-warning" href="#/imunisasi">
              <span class="insight-label">Imunisasi terlambat</span>
              <strong id="overdue-immunization-count">…</strong>
              <span class="insight-caption">Lihat dan catat imunisasi</span>
            </a>
            <a class="insight-card insight-positive" href="#/jadwal">
              <span class="insight-label">Kegiatan mendatang</span>
              <strong id="upcoming-schedule-count">…</strong>
              <span class="insight-caption">Buka jadwal kegiatan</span>
            </a>
          </section>

          <div class="chart-container">
            <div class="chart-title">
              <div>
                <span class="chart-eyebrow">Distribusi</span>
                <h2>Status gizi berdasarkan periode</h2>
              </div>
              <p>Perbandingan jumlah anak berdasarkan pemeriksaan terbaru pada setiap kategori.</p>
            </div>
            <div class="chart-canvas-wrap"><canvas id="stuntingChart"></canvas></div>
          </div>
        </div>
      </section>

      <div id="anak-modal" class="anak-modal hidden">
        <div class="modal">
          <div class="modal-header"><h2 id="modal-title">Daftar Anak</h2><button class="modal-close" onclick="closeDashboardModal()" aria-label="Tutup"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>
          <div class="modal-body" id="modal-list"></div>
        </div>
      </div>`;
  },

  async afterRender() {
    const token = localStorage.getItem("token");
    const [statistik, anakData, summary] = await Promise.all([
      getStatistik(token).catch(() => null),
      getStatusAnak(token).catch(() => []),
      getDashboardSummary(token).catch(() => null),
    ]);

    const safeStatistik = statistik || {};
    const safeAnakData = Array.isArray(anakData) ? anakData : [];

    const overdueCount = document.getElementById("overdue-immunization-count");
    if (overdueCount) overdueCount.textContent = String(summary?.imunisasi_terlambat ?? 0);
    const upcomingCount = document.getElementById("upcoming-schedule-count");
    if (upcomingCount) upcomingCount.textContent = String(summary?.kegiatan_mendatang ?? 0);

    const tahunList = Object.keys(safeStatistik).sort().reverse();
    if (!tahunList.includes("All")) tahunList.unshift("All");

    const tahunSelect = document.getElementById("tahun-select");
    if (!tahunSelect) return;
    tahunSelect.innerHTML = "";
    tahunList.forEach((tahun) => {
      const option = document.createElement("option");
      option.value = tahun;
      option.textContent = tahun === "All" ? "Semua Tahun" : tahun;
      tahunSelect.appendChild(option);
    });

    tahunAktif = "All";
    updateDashboard(tahunAktif, safeStatistik);

    tahunSelect.addEventListener("change", (event) => {
      tahunAktif = event.target.value;
      updateDashboard(tahunAktif, safeStatistik);
    });

    document.querySelectorAll(".summary-box").forEach((box) => {
      box.addEventListener("click", () => {
        const status = box.getAttribute("data-status");
        const targetLabels = labelMappingAPI[status] || [status];
        const filtered = safeAnakData.filter((anak) => {
          const checkupDate = parseDateOnly(anak.last_checkup_at);
          if (!checkupDate) return false;
          const tahunPemeriksaan = checkupDate.getFullYear().toString();
          const label = anak.label?.toLowerCase().trim();
          return targetLabels.map((item) => item.toLowerCase().trim()).includes(label) &&
            (tahunAktif === "All" || tahunPemeriksaan === tahunAktif);
        });
        tampilkanModal(filtered, status, tahunAktif);
      });
    });

    document.getElementById("anak-modal").addEventListener("click", (event) => {
      if (event.target.id === "anak-modal") closeDashboardModal();
    });
    window.onkeydown = (event) => { if (event.key === "Escape") closeDashboardModal(); };
    window.closeDashboardModal = closeDashboardModal;
  },
};

function updateDashboard(tahun, statistik) {
  const dataTahun = tahun === "All"
    ? Object.values(statistik).reduce((total, current) => {
        labelOrder.forEach((label) => { total[label] = (total[label] || 0) + (Number(current?.[label]) || 0); });
        return total;
      }, {})
    : statistik[tahun] || {};

  labelOrder.forEach((label) => {
    const span = document.getElementById(getSpanId(label));
    if (span) span.textContent = dataTahun[label] || 0;
  });

  const canvas = document.getElementById("stuntingChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (chartInstance) chartInstance.destroy();

  const periodLabel = tahun === "All" ? "Semua Tahun" : `Tahun ${tahun}`;
  chartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labelOrder.map(getLabelDisplay),
      datasets: [{
        label: `Statistik Anak (${periodLabel})`,
        data: labelOrder.map((label) => dataTahun[label] || 0),
        borderWidth: 0,
        borderRadius: 18,
        borderSkipped: false,
        backgroundColor: ["#3b82f6", "#f59e0b", "#f43f5e"],
        maxBarThickness: 76,
      }],
    },
    options: {
      layout: { padding: 0 }, responsive: true, maintainAspectRatio: false,
      plugins: {
        title: { display: false }, legend: { display: false },
        tooltip: { backgroundColor: "#0f1f3d", titleColor: "#ffffff", bodyColor: "#e2eaf5", padding: 12, cornerRadius: 10, displayColors: false, callbacks: { label: (context) => `${context.raw} anak` } },
      },
      scales: {
        y: { beginAtZero: true, ticks: { stepSize: 1, color: "#8492a8", precision: 0 }, grid: { color: "#e2eaf5" }, border: { display: false } },
        x: { ticks: { color: "#2c3a54", font: { weight: 700 } }, grid: { display: false }, border: { display: false } },
      },
    },
  });
}

const escHtml = (v = "") => String(v ?? "").replace(/[&<>'"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));

function tampilkanModal(data, status, tahunAktif) {
  const modal = document.getElementById("anak-modal");
  const title = document.getElementById("modal-title");
  const body = document.getElementById("modal-list");
  const sorted = [...data].sort((a, b) => {
    const dateA = parseDateOnly(a.last_checkup_at)?.getTime() || 0;
    const dateB = parseDateOnly(b.last_checkup_at)?.getTime() || 0;
    return dateB - dateA;
  });
  const periodeLabel = tahunAktif === "All" ? "Semua Tahun" : `Tahun ${tahunAktif}`;

  title.textContent = `${getLabelDisplay(status)} — ${periodeLabel}`;
  body.innerHTML = sorted.length === 0
    ? `<p class="modal-empty"><em>Tidak ada anak dengan status ini di ${escHtml(periodeLabel)}.</em></p>`
    : sorted.map((anak) => {
        const tanggalDate = parseDateOnly(anak.last_checkup_at);
        const tanggal = tanggalDate
          ? tanggalDate.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
          : "-";
        return `
        <button
          class="anak-item-card anak-item-card-btn"
          type="button"
          data-id="${escHtml(String(anak.id))}"
          aria-label="Buka detail ${escHtml(anak.nama)}"
        >
          <div class="anak-item-header"><strong>${escHtml(anak.nama)}</strong></div>
          <div class="anak-item-body">${escHtml(anak.jenis_kelamin)} · Umur: ${escHtml(String(anak.umur_bulan ?? "-"))} bln · TB: ${escHtml(String(anak.tinggi_badan ?? "-"))} cm · BB: ${escHtml(String(anak.berat_badan ?? "-"))} kg</div>
          <div class="anak-item-footer">Pemeriksaan terakhir: ${escHtml(tanggal)} <span class="modal-detail-hint">Buka detail <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span></div>
        </button>`;
      }).join("");

  // Navigate to detail on card click
  body.querySelectorAll(".anak-item-card-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      localStorage.setItem("anak_id", btn.dataset.id);
      closeDashboardModal();
      window.location.hash = "/detail-anak";
    });
  });

  modal.classList.remove("hidden");
  modal.classList.add("open");
}

function closeDashboardModal() {
  const modal = document.getElementById("anak-modal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.classList.add("hidden");
}

function getLabelDisplay(label) {
  switch (label) {
    case "Severely Stunted": return "Stunting Berat";
    case "Stunted": return "Stunting";
    case "Normal": return "Normal";
    default: return label;
  }
}

function getSpanId(label) {
  switch (label) {
    case "Severely Stunted": return "severely-stunted-count";
    case "Stunted": return "stunted-count";
    case "Normal": return "normal-count";
    default: return "";
  }
}

export default DashboardPage;
