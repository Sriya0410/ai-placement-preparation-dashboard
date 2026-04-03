import api from "./api";

export const getAdminSkillGapAnalytics = async () => {
  const response = await api.get("/skill-gap/admin");
  return response.data;
};