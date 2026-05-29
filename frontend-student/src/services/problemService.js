import API from "./api";

export const getProblems = async (params = {}) => {
  const res = await API.get("/problems", { params });
  return res.data;
};

export const getProblemCategories = async () => {
  const res = await API.get("/problems/categories");
  return res.data;
};

export const getProblemById = async (id, params = {}) => {
  const res = await API.get(`/problems/${id}`, { params });
  return res.data;
};

export const getStarterCodes = async (id) => {
  const res = await API.get(`/problems/${id}/starter-codes`);
  return res.data;
};

export const getProblemTestCases = async (id) => {
  const res = await API.get(`/problems/${id}/test-cases`);
  return res.data;
};