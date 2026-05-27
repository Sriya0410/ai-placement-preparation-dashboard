import API from "./api";

export const getMyResume = async () => {
  const response = await API.get("/resume/my");
  return response.data;
};

export const saveMyResume = async (payload) => {
  const response = await API.post("/resume/save", payload);
  return response.data;
};

export const analyzeMyResume = async () => {
  const response = await API.post("/resume/analyze");
  return response.data;
};

export const uploadAndAnalyzeResume = async (formData) => {
  const response = await API.post("/resume/upload-analyze", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const getMyResumeScore = async () => {
  const response = await API.get("/resume/my-score");
  return response.data;
};

export const getResumeTemplates = async () => {
  const response = await API.get("/resume/templates");
  return response.data;
};

export const updateMyResumeTemplate = async (selectedTemplate) => {
  const response = await API.put("/resume/template", {
    selected_template: selectedTemplate,
  });

  return response.data;
};