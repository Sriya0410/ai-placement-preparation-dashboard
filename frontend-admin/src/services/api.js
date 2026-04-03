import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

API.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("admin_token") || localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error?.response?.data?.message;

    if (
      error?.response?.status === 401 &&
      (message === "Token expired" || message === "Invalid token")
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("admin_token");
      localStorage.removeItem("user");
      window.location.href = "/admin/login";
    }

    return Promise.reject(error);
  }
);

export default API;