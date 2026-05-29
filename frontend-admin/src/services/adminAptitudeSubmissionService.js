import API from "./api";

export const getAdminAptitudeSubmissions = async (params = {}) => {
  try {
    const response = await API.get("/aptitude/admin/submissions", {
      params,
    });

    return response.data;
  } catch (error) {
    console.error("GET ADMIN APTITUDE SUBMISSIONS ERROR:", error);
    throw error;
  }
};

export const getAdminAptitudeSubmissionById = async (testId) => {
  try {
    const response = await API.get(`/aptitude/admin/submissions/${testId}`);
    return response.data;
  } catch (error) {
    console.error("GET ADMIN APTITUDE SUBMISSION BY ID ERROR:", error);
    throw error;
  }
};