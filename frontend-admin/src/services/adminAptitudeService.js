import API from "./api";

export const getAdminAptitudeQuestions = async (params = {}) => {
  const res = await API.get("/admin/aptitude", { params });
  return res.data;
};

export const createAdminAptitudeQuestion = async (payload) => {
  const res = await API.post("/admin/aptitude", payload);
  return res.data;
};

export const updateAdminAptitudeQuestion = async (id, payload) => {
  const res = await API.put(`/admin/aptitude/${id}`, payload);
  return res.data;
};

export const deleteAdminAptitudeQuestion = async (id) => {
  const res = await API.delete(`/admin/aptitude/${id}`);
  return res.data;
};

export const toggleAdminAptitudeQuestion = async (id) => {
  const res = await API.patch(`/admin/aptitude/${id}/toggle`);
  return res.data;
};