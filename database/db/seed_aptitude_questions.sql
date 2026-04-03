INSERT INTO aptitude_questions
(category, difficulty, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, status)
VALUES
('QUANTITATIVE', 'EASY', 'If 12 men can complete a work in 8 days, how many days will 8 men take to complete the same work?', '10', '12', '14', '16', 'B', 'Work is constant. Men × Days = constant. 12 × 8 = 96. 96 / 8 = 12 days.', 'ACTIVE'),
('QUANTITATIVE', 'MEDIUM', 'A train 120 meters long crosses a pole in 6 seconds. What is its speed?', '20 m/s', '18 m/s', '22 m/s', '24 m/s', 'A', 'Speed = Distance / Time = 120 / 6 = 20 m/s.', 'ACTIVE'),
('QUANTITATIVE', 'EASY', 'What is 25% of 480?', '100', '110', '120', '140', 'C', '25% of 480 = 480 / 4 = 120.', 'ACTIVE'),
('LOGICAL', 'EASY', 'Find the next number in the series: 2, 6, 12, 20, 30, ?', '36', '40', '42', '44', 'C', 'Pattern is n(n+1): 1×2, 2×3, 3×4, 4×5, 5×6, next is 6×7 = 42.', 'ACTIVE'),
('LOGICAL', 'MEDIUM', 'If all roses are flowers and some flowers fade जल्दी, then which statement is definitely true?', 'All flowers are roses', 'Some roses fade', 'Some flowers fade', 'No roses fade', 'C', 'Given directly that some flowers fade.', 'ACTIVE'),
('LOGICAL', 'EASY', 'If in a code language CAT is written as DBU, then DOG is written as?', 'EPH', 'EOH', 'EPG', 'DPH', 'A', 'Each letter is shifted by +1: D O G becomes E P H.', 'ACTIVE'),
('VERBAL', 'EASY', 'Choose the correct synonym of "Abundant".', 'Scarce', 'Plentiful', 'Weak', 'Tiny', 'B', 'Abundant means plentiful.', 'ACTIVE'),
('VERBAL', 'MEDIUM', 'Choose the correct antonym of "Expand".', 'Increase', 'Enlarge', 'Contract', 'Stretch', 'C', 'Antonym of expand is contract.', 'ACTIVE'),
('VERBAL', 'EASY', 'Fill in the blank: She _____ to the market every Sunday.', 'go', 'goes', 'gone', 'going', 'B', 'Subject is singular, so goes is correct.', 'ACTIVE'),
('VERBAL', 'MEDIUM', 'Choose the grammatically correct sentence.', 'He do not like coffee.', 'He does not likes coffee.', 'He does not like coffee.', 'He not like coffee.', 'C', 'Correct auxiliary and verb form.', 'ACTIVE');