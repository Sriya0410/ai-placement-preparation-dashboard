import API from "./api";

export const getAdminCommunicationSubmissions = async () => {
  try {
    const response = await API.get("/communication/admin/results");
    return response.data;
  } catch (error) {
    console.error("GET ADMIN COMMUNICATION SUBMISSIONS ERROR:", error);
    throw error;
  }
};