import api from "./api";

export const getStudentSkillGap = async () => {
  const response = await api.get("/skill-gap/student");
  return response.data;
};

export const getAdminSkillGap = async () => {
  const response = await api.get("/skill-gap/admin");
  return response.data;
};