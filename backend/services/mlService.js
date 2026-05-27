const axios = require("axios");

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:5001";
const ML_TIMEOUT_MS = Number(process.env.ML_TIMEOUT_MS || 20000);

exports.predictPlacementReadiness = async (payload) => {
  try {
    const response = await axios.post(`${ML_SERVICE_URL}/predict`, payload, {
      timeout: ML_TIMEOUT_MS,
      headers: {
        "Content-Type": "application/json",
      },
    });

    return response.data;
  } catch (error) {
    console.error(
      "ML Service Error:",
      error?.response?.data || error.message || error
    );

    throw new Error(
      error?.response?.data?.message ||
        error.message ||
        "ML service request failed"
    );
  }
};