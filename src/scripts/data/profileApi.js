const BASE_URL = "";

async function readJson(response, fallback) {
  const ct = response.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    const text = await response.text();
    throw new Error(`Server mengembalikan respons tidak valid (${response.status}). ${text.slice(0, 80)}`);
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || data.error || fallback);
  return data;
}

export async function getProfile(token) {
  const response = await fetch(`${BASE_URL}/api/profile`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await readJson(response, "Gagal mengambil profil");
  return result.data; // null saat belum ada profil — bukan error
}

export async function createProfile(token, profileData) {
  const response = await fetch(`${BASE_URL}/api/profile`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(profileData),
  });
  return readJson(response, "Gagal membuat profil");
}

export async function updateProfile(token, profileData) {
  const response = await fetch(`${BASE_URL}/api/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(profileData),
  });
  return readJson(response, "Gagal memperbarui profil");
}
