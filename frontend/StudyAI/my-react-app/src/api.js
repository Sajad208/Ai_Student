import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:3000",
});

// Attach the token to every request automatically
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// ---------- Auth ----------

export function isLoggedIn() {
    return Boolean(localStorage.getItem("token"));
}

export async function register(name, email, password) {
    const { data } = await api.post("/register", { name, email, password });
    return data;
}

export async function login(email, password) {
    const { data } = await api.post("/login", { email, password });
    localStorage.setItem("token", data.token);
    return data;
}

export function logout() {
    localStorage.removeItem("token");
}

// ---------- Files ----------

// Upload a file (do NOT set Content-Type manually: the browser adds the boundary)
export async function uploadFile(file) {
    const form = new FormData();
    form.append("file", file); // field name must be "file"
    const { data } = await api.post("/upload", form);
    return data; // { id, original_name, file_url, ... }
}

export async function getFiles() {
    const { data } = await api.get("/files");
    return data;
}

export async function deleteFile(id) {
    const { data } = await api.delete(`/files/${id}`);
    return data;
}

// ---------- Summaries ----------

// language: "ar" (default) or "en"
export async function summarizeFile(id, language = "ar") {
    const { data } = await api.post(`/files/${id}/summarize`, { language });
    return data; // { file_id, status, summary }
}

export async function getSummary(id) {
    const { data } = await api.get(`/files/${id}/summary`);
    return data.summary;
}
