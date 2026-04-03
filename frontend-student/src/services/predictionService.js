import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const REQUEST_TIMEOUT = 10000;

function getAuthHeaders() {
  const token = localStorage.getItem("token");

  return token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};
}

export const predictPlacement = async (payload) => {
  const response = await axios.post(`${API_BASE_URL}/predict`, payload, {
    headers: getAuthHeaders(),
    timeout: REQUEST_TIMEOUT,
  });

  return response.data;
};

export const getLatestPrediction = async (userId) => {
  if (!userId) {
    return {
      success: false,
      message: "User ID missing",
      data: null,
    };
  }

  const response = await axios.get(
    `${API_BASE_URL}/predict/latest/${userId}`,
    {
      headers: getAuthHeaders(),
      timeout: REQUEST_TIMEOUT,
    }
  );

  return response.data;
};