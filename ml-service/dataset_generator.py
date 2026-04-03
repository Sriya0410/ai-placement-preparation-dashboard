import os
import random
import pandas as pd
import numpy as np

random.seed(42)
np.random.seed(42)

OUTPUT_DIR = "data"
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "placement_readiness_dataset.csv")


def clamp(value, low, high):
    return max(low, min(high, value))


def generate_student_record():
    profile_type = random.choices(
        ["weak", "average", "good", "excellent"],
        weights=[20, 35, 30, 15],
        k=1
    )[0]

    if profile_type == "weak":
        coding = random.randint(20, 55)
        aptitude = random.randint(25, 60)
        communication = random.randint(25, 65)
        resume = random.randint(20, 55)
        mock_interview = random.randint(20, 55)
        internships = random.choice([0, 0, 0, 1])
        projects = random.randint(1, 3)
        certifications = random.randint(0, 2)
        cgpa = round(random.uniform(5.0, 7.0), 2)
        backlogs = random.choice([0, 1, 2, 3, 4])
        hackathons = random.choice([0, 0, 1])
    elif profile_type == "average":
        coding = random.randint(45, 75)
        aptitude = random.randint(45, 75)
        communication = random.randint(45, 80)
        resume = random.randint(40, 75)
        mock_interview = random.randint(40, 75)
        internships = random.choice([0, 1, 1, 2])
        projects = random.randint(2, 5)
        certifications = random.randint(1, 4)
        cgpa = round(random.uniform(6.0, 8.2), 2)
        backlogs = random.choice([0, 0, 1, 2])
        hackathons = random.choice([0, 1, 1, 2])
    elif profile_type == "good":
        coding = random.randint(65, 90)
        aptitude = random.randint(60, 88)
        communication = random.randint(60, 90)
        resume = random.randint(60, 88)
        mock_interview = random.randint(60, 88)
        internships = random.choice([1, 1, 2, 2, 3])
        projects = random.randint(3, 6)
        certifications = random.randint(2, 6)
        cgpa = round(random.uniform(7.0, 9.0), 2)
        backlogs = random.choice([0, 0, 0, 1])
        hackathons = random.choice([1, 1, 2, 3])
    else:
        coding = random.randint(80, 98)
        aptitude = random.randint(78, 96)
        communication = random.randint(75, 95)
        resume = random.randint(75, 96)
        mock_interview = random.randint(78, 97)
        internships = random.choice([2, 2, 3, 3, 4])
        projects = random.randint(4, 8)
        certifications = random.randint(3, 8)
        cgpa = round(random.uniform(8.0, 9.8), 2)
        backlogs = 0
        hackathons = random.choice([2, 3, 4])

    # Add controlled noise for realism
    coding = clamp(coding + random.randint(-5, 5), 0, 100)
    aptitude = clamp(aptitude + random.randint(-5, 5), 0, 100)
    communication = clamp(communication + random.randint(-5, 5), 0, 100)
    resume = clamp(resume + random.randint(-5, 5), 0, 100)
    mock_interview = clamp(mock_interview + random.randint(-5, 5), 0, 100)

    # Weighted readiness score
    readiness_score = (
        coding * 0.24 +
        aptitude * 0.20 +
        communication * 0.16 +
        resume * 0.12 +
        mock_interview * 0.18 +
        min(internships, 3) * 3.0 +
        min(projects, 6) * 1.8 +
        min(certifications, 6) * 1.2 +
        cgpa * 2.5 +
        min(hackathons, 4) * 1.5 -
        backlogs * 4.0
    )

    readiness_score = round(clamp(readiness_score, 0, 100), 2)

    # Label logic
    if readiness_score < 50:
        readiness_level = "Not Ready"
    elif readiness_score < 75:
        readiness_level = "Moderately Ready"
    else:
        readiness_level = "Placement Ready"

    return {
        "coding_score": coding,
        "aptitude_score": aptitude,
        "communication_score": communication,
        "resume_score": resume,
        "mock_interview_score": mock_interview,
        "internships": internships,
        "projects_count": projects,
        "certifications_count": certifications,
        "cgpa": cgpa,
        "backlogs": backlogs,
        "hackathons": hackathons,
        "readiness_score": readiness_score,
        "readiness_level": readiness_level
    }


def generate_dataset(num_rows=1000):
    data = [generate_student_record() for _ in range(num_rows)]
    df = pd.DataFrame(data)
    return df


if __name__ == "__main__":
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    df = generate_dataset(1000)
    df.to_csv(OUTPUT_FILE, index=False)

    print(f"Dataset generated successfully: {OUTPUT_FILE}")
    print("\nClass distribution:")
    print(df["readiness_level"].value_counts())
    print("\nSample rows:")
    print(df.head())