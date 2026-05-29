import api from "./api";

export const getStudentAnalytics = async () => {
  try {
    const response = await api.get("/analytics/student");
    return response.data;
  } catch (error) {
    console.error("GET STUDENT ANALYTICS ERROR:", error);
    throw error;
  }
};