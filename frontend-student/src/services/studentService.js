import API from "./api";

export const getStudentProfile = async (userId) => {
  if (!userId) {
    return {
      success: false,
      message: "User ID is required",
      data: null,
    };
  }

  const res = await API.get(`/student/profile/${userId}`);
  return res.data;
};

export const updateStudentProfile = async (userId, payload) => {
  if (!userId) {
    return {
      success: false,
      message: "User ID is required",
      data: null,
    };
  }

  const res = await API.put(`/student/profile/${userId}`, payload);
  return res.data;
};

export const changeStudentPassword = async (payload) => {
  const res = await API.put("/student/change-password", payload);
  return res.data;
};