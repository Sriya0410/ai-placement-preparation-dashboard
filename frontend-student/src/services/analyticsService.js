import api from "./api";

export const getStudentAnalytics = async () => {
  const response = await api.get("/analytics/student");
  return response.data;
};