import api from "./api";

export const getStudentSkillGap = async () => {
  const response = await api.get("/skill-gap/student");
  return response.data;
};