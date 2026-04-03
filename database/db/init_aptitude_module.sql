CREATE TABLE IF NOT EXISTS aptitude_questions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  section ENUM('QUANT', 'LOGICAL', 'VERBAL') NOT NULL,
  difficulty ENUM('EASY', 'MEDIUM', 'HARD') DEFAULT 'MEDIUM',
  question TEXT NOT NULL,
  option_a VARCHAR(255) NOT NULL,
  option_b VARCHAR(255) NOT NULL,
  option_c VARCHAR(255) NOT NULL,
  option_d VARCHAR(255) NOT NULL,
  correct_option ENUM('A', 'B', 'C', 'D') NOT NULL,
  explanation TEXT NULL,
  marks INT DEFAULT 1,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS aptitude_tests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  total_questions INT DEFAULT 0,
  total_marks INT DEFAULT 0,
  score INT DEFAULT 0,
  percentage DECIMAL(5,2) DEFAULT 0,
  status ENUM('STARTED', 'SUBMITTED') DEFAULT 'STARTED',
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  submitted_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS aptitude_test_answers (
  id INT PRIMARY KEY AUTO_INCREMENT,
  test_id INT NOT NULL,
  question_id INT NOT NULL,
  selected_option ENUM('A', 'B', 'C', 'D') NULL,
  is_correct TINYINT(1) DEFAULT 0,
  marks_obtained INT DEFAULT 0,
  FOREIGN KEY (test_id) REFERENCES aptitude_tests(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES aptitude_questions(id) ON DELETE CASCADE
);