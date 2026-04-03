CREATE TABLE IF NOT EXISTS interview_questions (
  category ENUM('HR', 'TECHNICAL', 'BEHAVIORAL', 'SITUATIONAL', 'COMMUNICATION') NOT NULL,
  difficulty ENUM('EASY', 'MEDIUM', 'HARD') NOT NULL DEFAULT 'MEDIUM',
  question_text TEXT NOT NULL,
  expected_points TEXT NULL,
  sample_answer TEXT NULL,
  status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS communication_attempts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  topic VARCHAR(255) NOT NULL,
  transcript LONGTEXT NULL,
  confidence_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  clarity_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  grammar_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  fluency_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  vocabulary_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  overall_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  feedback TEXT NULL,
  strengths TEXT NULL,
  improvements TEXT NULL,
  duration_seconds INT NOT NULL DEFAULT 0,
  attempt_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_comm_user (user_id),
  CONSTRAINT fk_comm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mock_interview_attempts (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL DEFAULT 'Mock Interview',
  mode ENUM('HR', 'TECHNICAL', 'MIXED') NOT NULL DEFAULT 'MIXED',
  total_questions INT NOT NULL DEFAULT 0,
  answered_questions INT NOT NULL DEFAULT 0,
  confidence_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  technical_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  communication_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  problem_solving_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  overall_score DECIMAL(5,2) NOT NULL DEFAULT 0,
  feedback TEXT NULL,
  strengths TEXT NULL,
  improvements TEXT NULL,
  recommendation TEXT NULL,
  started_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_mock_user (user_id),
  CONSTRAINT fk_mock_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mock_interview_responses (
  id INT PRIMARY KEY AUTO_INCREMENT,
  attempt_id INT NOT NULL,
  question_id INT NOT NULL,
  answer_text LONGTEXT NULL,
  score DECIMAL(5,2) NOT NULL DEFAULT 0,
  feedback TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_mock_attempt (attempt_id),
  INDEX idx_mock_question (question_id),
  CONSTRAINT fk_mock_response_attempt FOREIGN KEY (attempt_id) REFERENCES mock_interview_attempts(id) ON DELETE CASCADE,
  CONSTRAINT fk_mock_response_question FOREIGN KEY (question_id) REFERENCES interview_questions(id) ON DELETE CASCADE
);