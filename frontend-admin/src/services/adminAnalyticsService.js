import api from "./api";

export const getAdminAnalytics = async () => {
  try {
    const response = await api.get("/analytics/admin");
    return response.data;
  } catch (error) {
    console.error("GET ADMIN ANALYTICS ERROR:", error);
    throw error;
  }
};