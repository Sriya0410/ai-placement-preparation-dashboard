import API from "./api";

export const getAdminCodingSubmissions = async (params = {}) => {
  try {
    const response = await API.get("/admin/coding-submissions", { params });
    return response.data;
  } catch (error) {
    console.error("GET ADMIN CODING SUBMISSIONS ERROR:", error);
    throw error;
  }
};

export const getAdminCodingSubmissionById = async (id) => {
  try {
    const response = await API.get(`/admin/coding-submissions/${id}`);
    return response.data;
  } catch (error) {
    console.error("GET ADMIN CODING SUBMISSION BY ID ERROR:", error);
    throw error;
  }
};