const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const getToken = () => localStorage.getItem("pg_token");
export const getStoredUser = () => {
  try { return JSON.parse(localStorage.getItem("pg_user")); } catch { return null; }
};
export const saveSession = (token, user) => {
  localStorage.setItem("pg_token", token);
  localStorage.setItem("pg_user", JSON.stringify({ name: user.name, role: user.role, email: user.email }));
};
export const clearSession = () => {
  localStorage.removeItem("pg_token");
  localStorage.removeItem("pg_user");
};

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = {};
  if (auth) headers.Authorization = `Bearer ${getToken()}`;

  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || "Request failed");
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Public
  getRooms: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== "Any")
    ).toString();
    return request(`/rooms${qs ? `?${qs}` : ""}`);
  },
  getRoom: (id) => request(`/rooms/${id}`),
  sendEnquiry: (data) => request("/enquiries", { method: "POST", body: data }),

  // Accounts
  login: (data) => request("/auth/login", { method: "POST", body: data }),
  registerStart: (data) => request("/auth/register/start", { method: "POST", body: data }),
  registerVerify: (data) => request("/auth/register/verify", { method: "POST", body: data }),
  registerResend: (data) => request("/auth/register/resend", { method: "POST", body: data }),
  forgotPassword: (email) => request("/auth/forgot", { method: "POST", body: { email } }),
  resetPassword: (data) => request("/auth/reset", { method: "POST", body: data }),
  me: () => request("/auth/me", { auth: true }),

  // Owner: rooms and enquiries
  createRoom: (formData) => request("/rooms", { method: "POST", body: formData, auth: true }),
  updateRoom: (id, data) => request(`/rooms/${id}`, { method: "PUT", body: data, auth: true }),
  deleteRoom: (id) => request(`/rooms/${id}`, { method: "DELETE", auth: true }),
  addImages: (id, formData) =>
    request(`/rooms/${id}/images`, { method: "POST", body: formData, auth: true }),
  deleteImage: (id, imageId) =>
    request(`/rooms/${id}/images/${imageId}`, { method: "DELETE", auth: true }),
  getEnquiries: () => request("/enquiries", { auth: true }),
  updateEnquiry: (id, status) =>
    request(`/enquiries/${id}`, { method: "PATCH", body: { status }, auth: true }),
  deleteEnquiry: (id) => request(`/enquiries/${id}`, { method: "DELETE", auth: true }),

  // Owner: residents, complaints, payments
  getResidents: () => request("/residents", { auth: true }),
  updateResident: (id, data) => request(`/residents/${id}`, { method: "PATCH", body: data, auth: true }),
  getAllComplaints: () => request("/complaints", { auth: true }),
  updateComplaint: (id, data) => request(`/complaints/${id}`, { method: "PATCH", body: data, auth: true }),
  getAllPayments: (status = "") => request(`/payments${status ? `?status=${status}` : ""}`, { auth: true }),
  markPaid: (id) => request(`/payments/${id}/mark-paid`, { method: "PATCH", body: {}, auth: true }),
  runRentJobs: () => request("/payments/run-jobs", { method: "POST", body: {}, auth: true }),

  // Resident
  myPayments: () => request("/payments/mine", { auth: true }),
  createOrder: (id) => request(`/payments/${id}/order`, { method: "POST", body: {}, auth: true }),
  verifyPayment: (id, data) => request(`/payments/${id}/verify`, { method: "POST", body: data, auth: true }),
  myComplaints: () => request("/complaints/mine", { auth: true }),
  createComplaint: (data) => request("/complaints", { method: "POST", body: data, auth: true }),
  myNotifications: () => request("/notifications/mine", { auth: true }),
  readAllNotifications: () => request("/notifications/read-all", { method: "PATCH", body: {}, auth: true }),
};
