import axios from "axios";

const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:1000/api",
  timeout: 30000, // Add timeout to prevent hanging
});

// Add auth token and metadata-only request logging.
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log(` Main Frontend API Request: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    return config;
  },
  (error) => {
    console.error("API Request Error:", error.message);
    return Promise.reject(error);
  }
);

// Never copy response bodies to the console: account and admin responses may
// contain private user IDs or other personal data.
API.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error(" Main Frontend API Response Error:", error.message);
    if (error.response) {
      console.error("Error status:", error.response.status);
    } else if (error.request) {
      console.error("No response received");
    }
    return Promise.reject(error);
  }
);

export default API;
