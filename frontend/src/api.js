
import axios from "axios";
import { store } from "@/redux/store";
import { clearUser } from "@/redux/userSlice";

const apiBaseUrl =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.DEV ? "http://localhost:5000" : "");

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  timeout: 60000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isAuthCheck =
      url.includes("/api/auth/me") ||
      url.includes("/api/auth/login") ||
      url.includes("/api/auth/logout");

    if (status === 401 && !isAuthCheck && store.getState().auth.user) {
      store.dispatch(clearUser());
    }

    return Promise.reject(error);
  }
);

export default api;