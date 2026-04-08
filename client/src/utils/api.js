import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // 30s — scraping can take a while
});

export async function searchProducts(query) {
  const { data } = await api.get("/api/search", { params: { q: query } });
  return data;
}

export async function getPriceHistory(query) {
  const { data } = await api.get("/api/history", { params: { q: query } });
  return data;
}
