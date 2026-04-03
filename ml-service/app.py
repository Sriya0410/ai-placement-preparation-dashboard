import os
import pickle
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")

MODEL_PATH = os.path.join(MODELS_DIR, "placement_model.pkl")
SCALER_PATH = os.path.join(MODELS_DIR, "scaler.pkl")
LABEL_ENCODER_PATH = os.path.join(MODELS_DIR, "label_encoder.pkl")
FEATURE_COLUMNS_PATH = os.path.join(MODELS_DIR, "feature_columns.pkl")

app = Flask(__name__)
CORS(app)


def load_pickle(path):
    with open(path, "rb") as f:
        return pickle.load(f)


def validate_model_files():
    required_files = [
        MODEL_PATH,
        SCALER_PATH,
        LABEL_ENCODER_PATH,
        FEATURE_COLUMNS_PATH,
    ]
    missing = [file for file in required_files if not os.path.exists(file)]
    if missing:
        raise FileNotFoundError(
            "Missing model files:\n" + "\n".join(missing) + "\nRun train_model.py first."
        )


def safe_float(data, key, default=0.0):
    value = data.get(key, default)
    try:
        return float(value)
    except (TypeError, ValueError):
        raise ValueError(f"Invalid value for '{key}'")


def derive_weak_areas(data):
    mapping = {
        "coding_score": "Coding",
        "aptitude_score": "Aptitude",
        "communication_score": "Communication",
        "resume_score": "Resume",
        "mock_interview_score": "Mock Interview",
    }

    weak_areas = []
    for key, label in mapping.items():
        if float(data.get(key, 0)) < 60:
            weak_areas.append(label)
    return weak_areas


def derive_recommendations(data, weak_areas):
    recommendations = []

    if "Coding" in weak_areas:
        recommendations.append(
            "Practice DSA and coding problems daily on platforms like LeetCode and HackerRank."
        )
    if "Aptitude" in weak_areas:
        recommendations.append(
            "Improve quantitative aptitude, logical reasoning, and verbal ability with regular mock tests."
        )
    if "Communication" in weak_areas:
        recommendations.append(
            "Work on spoken English, confidence, clarity, and interview communication skills."
        )
    if "Resume" in weak_areas:
        recommendations.append(
            "Enhance your resume by adding measurable achievements, strong projects, and clear formatting."
        )
    if "Mock Interview" in weak_areas:
        recommendations.append(
            "Attend mock interviews and practice HR plus technical interview questions regularly."
        )

    if float(data.get("internships", 0)) == 0:
        recommendations.append(
            "Try to gain internship experience or real-world exposure through virtual internships or freelance work."
        )

    if float(data.get("projects_count", 0)) < 2:
        recommendations.append(
            "Build 2 to 3 solid portfolio projects to strengthen your practical profile."
        )

    if float(data.get("certifications_count", 0)) < 2:
        recommendations.append(
            "Add relevant certifications in programming, aptitude, communication, or domain-specific skills."
        )

    if float(data.get("backlogs", 0)) > 0:
        recommendations.append(
            "Clear academic backlogs as early as possible to improve placement eligibility."
        )

    if float(data.get("cgpa", 0)) < 7.0:
        recommendations.append(
            "Maintain a stronger CGPA, as many companies use academic cutoffs in shortlisting."
        )

    if not recommendations:
        recommendations.append(
            "You are performing well. Focus on consistency, advanced interview practice, and company-specific preparation."
        )

    return recommendations


def calculate_average_core_score(data):
    return round(
        (
            data["coding_score"]
            + data["aptitude_score"]
            + data["communication_score"]
            + data["resume_score"]
            + data["mock_interview_score"]
        ) / 5,
        2,
    )


def calculate_core_average(data):
    return round(
        (
            data["coding_score"]
            + data["aptitude_score"]
            + data["communication_score"]
        ) / 3,
        2,
    )


def calculate_weighted_score(data):
    score = (
        data["coding_score"] * 0.30
        + data["aptitude_score"] * 0.20
        + data["communication_score"] * 0.20
        + data["resume_score"] * 0.10
        + data["mock_interview_score"] * 0.10
        + min(data["projects_count"] * 5, 10) * 0.04
        + min(data["internships"] * 10, 10) * 0.03
        + min(data["certifications_count"] * 5, 10) * 0.02
        + min(data["hackathons"] * 5, 10) * 0.01
        - min(data["backlogs"] * 5, 20) * 0.05
    )

    return round(max(0, min(100, score)), 2)


def rule_based_readiness(data):
    average_core_score = calculate_average_core_score(data)
    core_average = calculate_core_average(data)
    weighted_score = calculate_weighted_score(data)
    weak_areas = derive_weak_areas(data)
    recommendations = derive_recommendations(data, weak_areas)

    readiness_level = "Placement Ready"

    if core_average < 60 or data["coding_score"] < 50 or data["aptitude_score"] < 50:
        readiness_level = "Not Ready"
    elif core_average < 70 or average_core_score < 65 or len(weak_areas) >= 2:
        readiness_level = "Moderately Ready"
    else:
        readiness_level = "Placement Ready"

    probabilities = {
        "Not Ready": 0.0,
        "Moderately Ready": 0.0,
        "Placement Ready": 0.0,
    }

    if readiness_level == "Not Ready":
        probabilities = {
            "Not Ready": 78.0,
            "Moderately Ready": 17.0,
            "Placement Ready": 5.0,
        }
    elif readiness_level == "Moderately Ready":
        probabilities = {
            "Not Ready": 18.0,
            "Moderately Ready": 64.0,
            "Placement Ready": 18.0,
        }
    else:
        probabilities = {
            "Not Ready": 4.0,
            "Moderately Ready": 16.0,
            "Placement Ready": 80.0,
        }

    return {
        "readiness_level": readiness_level,
        "average_core_score": average_core_score,
        "core_average": core_average,
        "weighted_score": weighted_score,
        "weak_areas": weak_areas,
        "recommendations": recommendations,
        "probabilities": probabilities,
    }


def normalize_probability_map(probability_map):
    normalized = {
        "Not Ready": 0.0,
        "Moderately Ready": 0.0,
        "Placement Ready": 0.0,
    }

    for key, value in probability_map.items():
        normalized[str(key)] = round(float(value), 2)

    return normalized


def merge_ml_with_rules(input_data, ml_prediction_label, ml_probability_map):
    rule_result = rule_based_readiness(input_data)
    ml_probability_map = normalize_probability_map(ml_probability_map or {})

    final_readiness = rule_result["readiness_level"]
    core_average = rule_result["core_average"]

    if core_average < 60:
        final_readiness = "Not Ready"
    elif ml_prediction_label == "Not Ready":
        final_readiness = "Not Ready"
    elif core_average >= 60 and core_average < 70 and ml_prediction_label == "Placement Ready":
        final_readiness = "Moderately Ready"
    elif ml_prediction_label == "Moderately Ready":
        final_readiness = "Moderately Ready"
    elif core_average >= 70 and ml_prediction_label == "Placement Ready":
        final_readiness = "Placement Ready"

    final_probabilities = dict(rule_result["probabilities"])

    if ml_probability_map:
        final_probabilities = {
            "Not Ready": round(
                (ml_probability_map.get("Not Ready", rule_result["probabilities"]["Not Ready"])
                 + rule_result["probabilities"]["Not Ready"]) / 2,
                2,
            ),
            "Moderately Ready": round(
                (ml_probability_map.get(
                    "Moderately Ready",
                    rule_result["probabilities"]["Moderately Ready"]
                ) + rule_result["probabilities"]["Moderately Ready"]) / 2,
                2,
            ),
            "Placement Ready": round(
                (ml_probability_map.get(
                    "Placement Ready",
                    rule_result["probabilities"]["Placement Ready"]
                ) + rule_result["probabilities"]["Placement Ready"]) / 2,
                2,
            ),
        }

    return {
        "readiness_level": final_readiness,
        "average_core_score": rule_result["average_core_score"],
        "core_average": rule_result["core_average"],
        "weighted_score": rule_result["weighted_score"],
        "weak_areas": rule_result["weak_areas"],
        "recommendations": rule_result["recommendations"],
        "probabilities": final_probabilities,
    }


validate_model_files()

model = load_pickle(MODEL_PATH)
scaler = load_pickle(SCALER_PATH)
label_encoder = load_pickle(LABEL_ENCODER_PATH)
feature_columns = load_pickle(FEATURE_COLUMNS_PATH)

print("✅ ML service started")
print("✅ Model loaded from:", MODEL_PATH)
print("✅ Feature columns:", feature_columns)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "AI Placement Readiness Prediction API is running"
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "model_loaded": True,
        "feature_count": len(feature_columns)
    })


@app.route("/predict", methods=["POST"])
def predict():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "message": "No input data provided"
            }), 400

        input_data = {
            "coding_score": safe_float(data, "coding_score"),
            "aptitude_score": safe_float(data, "aptitude_score"),
            "communication_score": safe_float(data, "communication_score"),
            "resume_score": safe_float(data, "resume_score"),
            "mock_interview_score": safe_float(data, "mock_interview_score"),
            "internships": safe_float(data, "internships"),
            "projects_count": safe_float(data, "projects_count"),
            "certifications_count": safe_float(data, "certifications_count"),
            "cgpa": safe_float(data, "cgpa"),
            "backlogs": safe_float(data, "backlogs"),
            "hackathons": safe_float(data, "hackathons"),
        }

        missing_features = [col for col in feature_columns if col not in input_data]
        if missing_features:
            return jsonify({
                "success": False,
                "message": f"Missing required features: {missing_features}"
            }), 400

        values = [input_data[col] for col in feature_columns]
        input_array = np.array([values], dtype=float)
        scaled_input = scaler.transform(input_array)

        prediction_encoded = model.predict(scaled_input)[0]
        prediction_label = label_encoder.inverse_transform([prediction_encoded])[0]

        probability_map = {}
        if hasattr(model, "predict_proba"):
            probabilities = model.predict_proba(scaled_input)[0]
            class_names = label_encoder.classes_
            probability_map = {
                str(class_names[i]): round(float(probabilities[i]) * 100, 2)
                for i in range(len(class_names))
            }

        merged_result = merge_ml_with_rules(
            input_data,
            prediction_label,
            probability_map
        )

        return jsonify({
            "success": True,
            "prediction": {
                "readiness_level": merged_result["readiness_level"],
                "average_core_score": merged_result["average_core_score"],
                "core_average": merged_result["core_average"],
                "weighted_score": merged_result["weighted_score"],
                "weak_areas": merged_result["weak_areas"],
                "recommendations": merged_result["recommendations"],
                "probabilities": merged_result["probabilities"],
                "ml_prediction_label": prediction_label,
                "ml_probabilities": normalize_probability_map(probability_map),
            }
        }), 200

    except ValueError as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 400

    except Exception as e:
        print("❌ Prediction failed:", str(e))
        return jsonify({
            "success": False,
            "message": "Prediction failed",
            "error": str(e)
        }), 500


if __name__ == "__main__":
    app.run(debug=False, host="0.0.0.0", port=5001, threaded=True)