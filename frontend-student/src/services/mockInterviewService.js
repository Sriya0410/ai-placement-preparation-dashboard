import API from "./api";

export const startMockInterview = async (payload) => {
  const response = await API.post("/mock-interviews/start", payload);
  return response.data;
};

export const submitMockInterview = async (payload) => {
  const response = await API.post("/mock-interviews/submit", payload);
  return response.data;
};

export const getMyMockInterviews = async () => {
  const response = await API.get("/mock-interviews/my-attempts");
  return response.data;
};

export const getMockInterviewDetails = async (attemptId) => {
  if (!attemptId) {
    return {
      ok: false,
      success: false,
      message: "Attempt ID missing",
      data: null,
    };
  }

  const response = await API.get(`/mock-interviews/my-attempts/${attemptId}`);
  return response.data;
};