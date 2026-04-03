import API from "./api";

export const runCode = async (payload) => {
  const res = await API.post("/code/run", payload);
  return res.data;
};

export const submitCode = async (payload) => {
  const res = await API.post("/code/submit", payload);
  return res.data;
};

export const getCodingPracticeStats = async (userId) => {
  if (!userId) {
    return {
      success: false,
      data: {
        solvedCount: 0,
        totalProblems: 51,
        overallScore: 0,
      },
    };
  }

  try {
    const res = await API.get(`/code/stats/${userId}`);

    return {
      success: Boolean(res.data?.success),
      data: {
        solvedCount: Number(res.data?.data?.solvedCount || 0),
        totalProblems: Number(res.data?.data?.totalProblems || 51),
        overallScore: Number(res.data?.data?.overallScore || 0),
      },
    };
  } catch (error) {
    console.error("getCodingPracticeStats error:", error);
    return {
      success: false,
      data: {
        solvedCount: 0,
        totalProblems: 51,
        overallScore: 0,
      },
    };
  }
};

export const getSubmissions = async (userId, problemId) => {
  if (!userId || !problemId) {
    return {
      success: false,
      data: [],
    };
  }

  const res = await API.get(`/student/submissions/${userId}/${problemId}`);
  return res.data;
};

export const getSubmissionDetails = async (submissionId) => {
  if (!submissionId) {
    return {
      success: false,
      data: null,
    };
  }

  const res = await API.get(`/student/submission/${submissionId}`);
  return res.data;
};