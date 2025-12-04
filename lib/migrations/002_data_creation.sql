-- Seed data for courses, pages, sections, blocks, and relationships
BEGIN;

-- Insert 10 courses
INSERT INTO course (title) VALUES
   ('Computer Science 101'),
   ('Mathematics 101'),
   ('Physics 101'),
   ('Biology 101'),
   ('Chemistry 101'),
   ('History 101'),
   ('English 101'),
   ('Economics 101'),
   ('Psychology 101'),
   ('Philosophy 101')
    ON CONFLICT DO NOTHING;

-- Insert 10 pages
INSERT INTO page (title) VALUES
     ('Home Page'),
     ('Chapter 1 Page'),
     ('Chapter 2 Page'),
     ('Chapter 3 Page'),
     ('Exercises Page'),
     ('Quiz Page'),
     ('Summary Page'),
     ('Lab Page'),
     ('Discussion Page'),
     ('Final Page')
    ON CONFLICT DO NOTHING;

-- Insert 10 sections (1 per courses)
INSERT INTO section (course_id, title, year, semester, term) VALUES
    ((SELECT id FROM course WHERE title = 'Computer Science 101'), 'CS Section', 2025, 'Fall', 'Full Term'),
    ((SELECT id FROM course WHERE title = 'Mathematics 101'), 'Math Section', 2025, 'Fall', 'Full Term'),
    ((SELECT id FROM course WHERE title = 'Physics 101'), 'Physics Section', 2025, 'Spring', 'Full Term'),
    ((SELECT id FROM course WHERE title = 'Biology 101'), 'Biology Section', 2025, 'Spring', 'Full Term'),
    ((SELECT id FROM course WHERE title = 'Chemistry 101'), 'Chemistry Section', 2025, 'Summer', 'Full Term'),
    ((SELECT id FROM course WHERE title = 'History 101'), 'History Section', 2025, 'Fall', 'Half Term'),
    ((SELECT id FROM course WHERE title = 'English 101'), 'English Section', 2025, 'Spring', 'Half Term'),
    ((SELECT id FROM course WHERE title = 'Economics 101'), 'Economics Section', 2025, 'Fall', 'Full Term'),
    ((SELECT id FROM course WHERE title = 'Psychology 101'), 'Psychology Section', 2025, 'Spring', 'Full Term'),
    ((SELECT id FROM course WHERE title = 'Philosophy 101'), 'Philosophy Section', 2025, 'Summer', 'Full Term')
    ON CONFLICT DO NOTHING;

-- Insert 40 blocks (4 per page for simplicity)
INSERT INTO block (title, content) VALUES
   ('Intro Block', 'Welcome!'),
   ('Content Block 1', 'Main content 1'),
   ('Content Block 2', 'Main content 2'),
   ('Content Block 3', 'Main content 3'),
   ('Content Block 4', 'Main content 4'),
   ('Content Block 5', 'Main content 5'),
   ('Exercise Block', 'Practice exercises'),
   ('Quiz Block', 'Quiz content'),
   ('Summary Block', 'Summary content'),
   ('Lab Block', 'Lab instructions'),
   ('Discussion Block', 'Discussion topics'),
   ('Final Block', 'Final notes'),
   ('Extra Block 1', 'Extra content 1'),
   ('Extra Block 2', 'Extra content 2'),
   ('Extra Block 3', 'Extra content 3'),
   ('Extra Block 4', 'Extra content 4'),
   ('Extra Block 5', 'Extra content 5'),
   ('Extra Block 6', 'Extra content 6'),
   ('Extra Block 7', 'Extra content 7'),
   ('Extra Block 8', 'Extra content 8'),
   ('Extra Block 9', 'Extra content 9'),
   ('Extra Block 10', 'Extra content 10'),
   ('Extra Block 11', 'Extra content 11'),
   ('Extra Block 12', 'Extra content 12'),
   ('Extra Block 13', 'Extra content 13'),
   ('Extra Block 14', 'Extra content 14'),
   ('Extra Block 15', 'Extra content 15'),
   ('Extra Block 16', 'Extra content 16'),
   ('Extra Block 17', 'Extra content 17'),
   ('Extra Block 18', 'Extra content 18'),
   ('Extra Block 19', 'Extra content 19'),
   ('Extra Block 20', 'Extra content 20'),
   ('Extra Block 21', 'Extra content 21'),
   ('Extra Block 22', 'Extra content 22'),
   ('Extra Block 23', 'Extra content 23'),
   ('Extra Block 24', 'Extra content 24'),
   ('Extra Block 25', 'Extra content 25'),
   ('Extra Block 26', 'Extra content 26'),
   ('Extra Block 27', 'Extra content 27'),
   ('Extra Block 28', 'Extra content 28')
    ON CONFLICT DO NOTHING;

-- Link pages to blocks (3–5 blocks per page)
-- For simplicity, first 4 blocks for page 1, next 4 blocks for page 2, etc.
INSERT INTO page_blocks (page_id, block_id) VALUES
    ((SELECT id FROM page WHERE title = 'Home Page'), (SELECT id FROM block WHERE title = 'Intro Block')),
    ((SELECT id FROM page WHERE title = 'Home Page'), (SELECT id FROM block WHERE title = 'Content Block 1')),
    ((SELECT id FROM page WHERE title = 'Home Page'), (SELECT id FROM block WHERE title = 'Content Block 2')),
    ((SELECT id FROM page WHERE title = 'Home Page'), (SELECT id FROM block WHERE title = 'Content Block 3')),

    ((SELECT id FROM page WHERE title = 'Chapter 1 Page'), (SELECT id FROM block WHERE title = 'Content Block 4')),
    ((SELECT id FROM page WHERE title = 'Chapter 1 Page'), (SELECT id FROM block WHERE title = 'Content Block 5')),
    ((SELECT id FROM page WHERE title = 'Chapter 1 Page'), (SELECT id FROM block WHERE title = 'Exercise Block')),
    ((SELECT id FROM page WHERE title = 'Chapter 1 Page'), (SELECT id FROM block WHERE title = 'Quiz Block')),

    ((SELECT id FROM page WHERE title = 'Chapter 2 Page'), (SELECT id FROM block WHERE title = 'Summary Block')),
    ((SELECT id FROM page WHERE title = 'Chapter 2 Page'), (SELECT id FROM block WHERE title = 'Lab Block')),
    ((SELECT id FROM page WHERE title = 'Chapter 2 Page'), (SELECT id FROM block WHERE title = 'Discussion Block')),
    ((SELECT id FROM page WHERE title = 'Chapter 2 Page'), (SELECT id FROM block WHERE title = 'Final Block')),

    ((SELECT id FROM page WHERE title = 'Chapter 3 Page'), (SELECT id FROM block WHERE title = 'Extra Block 1')),
    ((SELECT id FROM page WHERE title = 'Chapter 3 Page'), (SELECT id FROM block WHERE title = 'Extra Block 2')),
    ((SELECT id FROM page WHERE title = 'Chapter 3 Page'), (SELECT id FROM block WHERE title = 'Extra Block 3')),

    ((SELECT id FROM page WHERE title = 'Exercises Page'), (SELECT id FROM block WHERE title = 'Extra Block 4')),
    ((SELECT id FROM page WHERE title = 'Exercises Page'), (SELECT id FROM block WHERE title = 'Extra Block 5')),
    ((SELECT id FROM page WHERE title = 'Exercises Page'), (SELECT id FROM block WHERE title = 'Extra Block 6')),

    ((SELECT id FROM page WHERE title = 'Quiz Page'), (SELECT id FROM block WHERE title = 'Extra Block 7')),
    ((SELECT id FROM page WHERE title = 'Quiz Page'), (SELECT id FROM block WHERE title = 'Extra Block 8')),
    ((SELECT id FROM page WHERE title = 'Quiz Page'), (SELECT id FROM block WHERE title = 'Extra Block 9')),

    ((SELECT id FROM page WHERE title = 'Summary Page'), (SELECT id FROM block WHERE title = 'Extra Block 10')),
    ((SELECT id FROM page WHERE title = 'Summary Page'), (SELECT id FROM block WHERE title = 'Extra Block 11')),
    ((SELECT id FROM page WHERE title = 'Summary Page'), (SELECT id FROM block WHERE title = 'Extra Block 12')),

    ((SELECT id FROM page WHERE title = 'Lab Page'), (SELECT id FROM block WHERE title = 'Extra Block 13')),
    ((SELECT id FROM page WHERE title = 'Lab Page'), (SELECT id FROM block WHERE title = 'Extra Block 14')),
    ((SELECT id FROM page WHERE title = 'Lab Page'), (SELECT id FROM block WHERE title = 'Extra Block 15')),

    ((SELECT id FROM page WHERE title = 'Discussion Page'), (SELECT id FROM block WHERE title = 'Extra Block 16')),
    ((SELECT id FROM page WHERE title = 'Discussion Page'), (SELECT id FROM block WHERE title = 'Extra Block 17')),
    ((SELECT id FROM page WHERE title = 'Discussion Page'), (SELECT id FROM block WHERE title = 'Extra Block 18')),

    ((SELECT id FROM page WHERE title = 'Final Page'), (SELECT id FROM block WHERE title = 'Extra Block 19')),
    ((SELECT id FROM page WHERE title = 'Final Page'), (SELECT id FROM block WHERE title = 'Extra Block 20'))
    ON CONFLICT DO NOTHING;

-- Link sections to pages (1 section → multiple pages)
INSERT INTO section_pages (section_id, page_id) VALUES
    ((SELECT id FROM section WHERE title = 'CS Section'), (SELECT id FROM page WHERE title = 'Home Page')),
    ((SELECT id FROM section WHERE title = 'CS Section'), (SELECT id FROM page WHERE title = 'Chapter 1 Page')),
    ((SELECT id FROM section WHERE title = 'Math Section'), (SELECT id FROM page WHERE title = 'Chapter 2 Page')),
    ((SELECT id FROM section WHERE title = 'Physics Section'), (SELECT id FROM page WHERE title = 'Chapter 3 Page')),
    ((SELECT id FROM section WHERE title = 'Biology Section'), (SELECT id FROM page WHERE title = 'Exercises Page')),
    ((SELECT id FROM section WHERE title = 'Chemistry Section'), (SELECT id FROM page WHERE title = 'Quiz Page')),
    ((SELECT id FROM section WHERE title = 'History Section'), (SELECT id FROM page WHERE title = 'Summary Page')),
    ((SELECT id FROM section WHERE title = 'English Section'), (SELECT id FROM page WHERE title = 'Lab Page')),
    ((SELECT id FROM section WHERE title = 'Economics Section'), (SELECT id FROM page WHERE title = 'Discussion Page')),
    ((SELECT id FROM section WHERE title = 'Psychology Section'), (SELECT id FROM page WHERE title = 'Final Page')),
    ((SELECT id FROM section WHERE title = 'Philosophy Section'), (SELECT id FROM page WHERE title = 'Home Page'))
    ON CONFLICT DO NOTHING;

COMMIT;

