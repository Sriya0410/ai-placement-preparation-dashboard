import API from "./api";

export const getAptitudeQuestions = async () => {
  const res = await API.get("/aptitude/questions");
  return res.data;
};

export const startAptitudeTest = async () => {
  const res = await API.post("/aptitude/start");
  return res.data;
};

export const getTestQuestions = async (testId) => {
  const res = await API.get(`/aptitude/test/${testId}`);
  return res.data;
};

export const saveAnswer = async (testId, questionId, selectedOption) => {
  const res = await API.put(`/aptitude/test/${testId}/answer/${questionId}`, {
    selectedOption,
  });
  return res.data;
};

export const submitAptitudeTest = async (testId) => {
  const res = await API.post(`/aptitude/test/${testId}/submit`);
  return res.data;
};

export const getTestResult = async (testId) => {
  const res = await API.get(`/aptitude/test/${testId}/result`);
  return res.data;
};

export const getMyAptitudeHistory = async () => {
  const res = await API.get("/aptitude/history");
  return res.data;
};