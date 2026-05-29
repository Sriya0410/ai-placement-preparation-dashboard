import API from "./api";

export const getAdminResumeList = async () => {
  try {
    const response = await API.get("/resume/admin/list");
    return response.data;
  } catch (error) {
    console.error("GET ADMIN RESUME LIST ERROR:", error);
    throw error;
  }
};

export const getAdminResumeAnalytics = async () => {
  try {
    const response = await API.get("/resume/admin/analytics");
    return response.data;
  } catch (error) {
    console.error("GET ADMIN RESUME ANALYTICS ERROR:", error);
    throw error;
  }
};

export const getAdminResumeById = async (resumeId) => {
  try {
    if (!resumeId) {
      throw new Error("Resume ID is required");
    }

    const response = await API.get(`/resume/admin/${resumeId}`);
    return response.data;
  } catch (error) {
    console.error("GET ADMIN RESUME BY ID ERROR:", error);
    throw error;
  }
};