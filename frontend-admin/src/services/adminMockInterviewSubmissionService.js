import API from "./api";

export const getAdminMockInterviewSubmissions = async () => {
  try {
    const response = await API.get("/mock-interviews/admin/results");
    return response.data;
  } catch (error) {
    console.error("GET ADMIN MOCK INTERVIEW SUBMISSIONS ERROR:", error);
    throw error;
  }
};