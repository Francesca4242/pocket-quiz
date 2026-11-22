-- Optional "right answer" for questions that have one (e.g. whales)
ALTER TABLE questions ADD COLUMN answer TEXT;

INSERT INTO questions (text, category, author, answer) VALUES
('Was 9-11 an inside job?', 'Chaos', 'The Crew', NULL),
('When we are both old and in wheelchairs, where will we race to?', 'Hypothetical', 'The Crew', NULL),
('What is your favourite type of whale?', 'Weird', 'The Crew', 'Humpback, blue, orca, beluga or narwhal are all correct. "Shark" is an instant red flag 🚩'),
('If you had a superpower, what would it be?', 'Hypothetical', 'The Crew', NULL);
