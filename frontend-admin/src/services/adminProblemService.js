import API from "./api";

export const getAdminProblemCategories = async () => {
  const res = await API.get("/admin/problems/categories");
  return res.data;
};

export const getAdminProblems = async () => {
  const res = await API.get("/admin/problems");
  return res.data;
};

export const getAdminProblemById = async (id) => {
  const res = await API.get(`/admin/problems/${id}`);
  return res.data;
};

export const createAdminProblem = async (payload) => {
  const res = await API.post("/admin/problems", payload);
  return res.data;
};

export const updateAdminProblem = async (id, payload) => {
  const res = await API.put(`/admin/problems/${id}`, payload);
  return res.data;
};

export const getAdminProblemStarterCodes = async (id) => {
  const res = await API.get(`/admin/problems/${id}/starter-codes`);
  return res.data;
};

export const saveAdminProblemStarterCodes = async (id, payload) => {
  const res = await API.post(`/admin/problems/${id}/starter-codes`, payload);
  return res.data;
};

export const getAdminProblemTestCases = async (id) => {
  const res = await API.get(`/admin/problems/${id}/test-cases`);
  return res.data;
};

export const saveAdminProblemTestCases = async (id, payload) => {
  const res = await API.post(`/admin/problems/${id}/test-cases`, payload);
  return res.data;
};