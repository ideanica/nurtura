// utils/auth-guard.js

export function isAuthenticated() {
  return !!localStorage.getItem("token");
}

export function getStepStatus() {
  return {
    step1: localStorage.getItem("step1_completed") === "true",
    step2: localStorage.getItem("step2_completed") === "true",
    step3: localStorage.getItem("step3_completed") === "true",
  };
}

/**
 * Mengecek apakah route saat ini boleh diakses.
 * @param {string} currentRoute - Hash path saat ini, misal "/dashboard"
 * @returns {string|null} - Jika perlu redirect, kembalikan path tujuan. Jika aman, return null.
 */
export function protectRoute(currentRoute) {
  const publicRoutes = ["/login", "/register", "/buat-klinik-anak", "/welcome"];
  const token = localStorage.getItem("token");
  const steps = getStepStatus();

  // 🔒 Belum login & akses route privat
  if (!token && !publicRoutes.includes(currentRoute)) {
    return "/login";
  }

  // ✅ Sudah login dan semua step selesai — boleh ke mana saja
  if (token && steps.step1 && steps.step2 && steps.step3) {
    // Jangan biarkan user yang sudah selesai onboarding kembali ke halaman onboarding
    if (currentRoute === "/register" || currentRoute === "/buat-klinik-anak" || currentRoute === "/welcome") {
      return "/dashboard";
    }
    return null;
  }

  // 🧭 Skenario step-by-step onboarding
  if (token && !steps.step1 && currentRoute !== "/register") {
    return "/register";
  }

  if (
    token &&
    steps.step1 &&
    !steps.step2 &&
    currentRoute !== "/buat-klinik-anak"
  ) {
    return "/buat-klinik-anak";
  }

  if (
    token &&
    steps.step1 &&
    steps.step2 &&
    !steps.step3 &&
    currentRoute !== "/welcome"
  ) {
    return "/welcome";
  }

  // ✅ Aman
  return null;
}
