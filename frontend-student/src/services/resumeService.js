import API from "./api";

export const getMyResume = async () => {
  try {
    const response = await API.get("/resume/my");
    return response.data;
  } catch (error) {
    console.error("GET MY RESUME ERROR:", error);
    throw error;
  }
};

export const saveMyResume = async (payload) => {
  try {
    const response = await API.post("/resume/save", payload);
    return response.data;
  } catch (error) {
    console.error("SAVE MY RESUME ERROR:", error);
    throw error;
  }
};

export const analyzeMyResume = async () => {
  try {
    const response = await API.post("/resume/analyze");
    return response.data;
  } catch (error) {
    console.error("ANALYZE MY RESUME ERROR:", error);
    throw error;
  }
};

export const uploadAndAnalyzeResume = async (formData) => {
  try {
    const response = await API.post("/resume/upload-analyze", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  } catch (error) {
    console.error("UPLOAD AND ANALYZE RESUME ERROR:", error);
    throw error;
  }
};

export const getMyResumeScore = async () => {
  try {
    const response = await API.get("/resume/my-score");
    return response.data;
  } catch (error) {
    console.error("GET MY RESUME SCORE ERROR:", error);
    throw error;
  }
};

export const getResumeTemplates = async () => {
  try {
    const response = await API.get("/resume/templates");
    return response.data;
  } catch (error) {
    console.error("GET RESUME TEMPLATES ERROR:", error);
    throw error;
  }
};

export const updateMyResumeTemplate = async (selectedTemplate) => {
  try {
    const response = await API.put("/resume/template", {
      selected_template: selectedTemplate,
    });

    return response.data;
  } catch (error) {
    console.error("UPDATE MY RESUME TEMPLATE ERROR:", error);
    throw error;
  }
};