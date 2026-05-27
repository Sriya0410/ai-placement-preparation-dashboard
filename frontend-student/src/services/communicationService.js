import API from "./api";

export const submitCommunicationAttempt = async (payload) => {
  const response = await API.post("/communication/submit", payload);
  return response.data;
};

export const getMyCommunicationAttempts = async () => {
  const response = await API.get("/communication/my-attempts");
  return response.data;
};

export const getCommunicationSummary = async () => {
  const response = await API.get("/communication/summary");
  return response.data;
};