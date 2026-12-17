import axios from 'axios';

// Di produksi (Vercel), set VITE_API_URL ke URL backend Render (contoh: https://jadwal-kapal-api.onrender.com)
// Di development lokal / ngrok, fallback '' memakai Vite proxy (/api -> http://localhost:5000)
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export default api;
