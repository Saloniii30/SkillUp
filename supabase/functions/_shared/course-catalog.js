globalThis.SkillUpCourses = {
  web: {
    id: 'web',
    icon: '🌐',
    color: 'web-cover',
    title: 'Web Development Fundamentals',
    summary: 'Build accessible, responsive, interactive websites from scratch.',
    hours: 36,
    rating: '4.9',
    project: 'Personal Portfolio Website',
    modules: [
      {
        title: 'Introduction to Web Development',
        topic: 'Web Basics',
        lessons: [
          [
            'How the Web Works',
            'Understand websites, browsers, servers, URLs, HTTP, and client-server architecture.',
            'A browser sends an HTTP request; a server returns HTML, CSS, JavaScript, or data.',
          ],
          [
            'Frontend, Backend & Databases',
            'Identify the responsibilities of each application layer.',
            'For an online store: frontend shows products, backend processes orders, and the database stores inventory.',
          ],
        ],
        assignment: [
          'Map an E-commerce Website',
          'Identify its frontend, backend, database, and three client-server interactions.',
        ],
      },
      {
        title: 'HTML Foundations',
        topic: 'HTML',
        lessons: [
          [
            'Document Structure',
            'Create a valid HTML document using semantic structure.',
            '<!doctype html>\n<html>\n  <body><h1>Hello SkillUp!</h1></body>\n</html>',
          ],
          [
            'Text, Links & Media',
            'Use headings, paragraphs, lists, links, and accessible images.',
            '<img src="profile.jpg" alt="Portrait of the learner">',
          ],
          [
            'Tables & Forms',
            'Collect structured input with labels and suitable controls.',
            '<label>Email <input type="email" required></label>',
          ],
          [
            'Semantic HTML & Accessibility',
            'Choose meaningful elements and accessible labels.',
            'Use <nav>, <main>, <article>, and <footer> instead of generic containers.',
          ],
        ],
        assignment: [
          'Build Your Profile Page',
          'Include your name, photograph, education, hobbies, semantic structure, and accessible image text.',
        ],
      },
      {
        title: 'CSS Styling & Layout',
        topic: 'CSS',
        lessons: [
          [
            'Selectors & Cascade',
            'Apply selectors and understand specificity and inheritance.',
            '.card { color: navy; }',
          ],
          [
            'Box Model',
            'Control content, padding, borders, and margins.',
            '.card { padding: 1rem; border: 1px solid; }',
          ],
          [
            'Flexbox & Grid',
            'Build one- and two-dimensional layouts.',
            '.layout { display: grid; grid-template-columns: repeat(3, 1fr); }',
          ],
          [
            'Responsive Design',
            'Adapt layouts using fluid sizing and media queries.',
            '@media (max-width: 600px) { .layout { grid-template-columns: 1fr; } }',
          ],
        ],
        assignment: [
          'Responsive Profile Card',
          'Add a profile image, name, bio, social links, Flexbox, hover effects, and a mobile layout.',
        ],
      },
      {
        title: 'JavaScript Essentials',
        topic: 'JavaScript',
        lessons: [
          [
            'Variables & Data Types',
            'Use const and let with strings, numbers, booleans, arrays, and objects.',
            'const learner = { name: "Arjun", xp: 120 };',
          ],
          [
            'Conditions & Loops',
            'Control program flow with decisions and iteration.',
            'for (const course of courses) console.log(course);',
          ],
          [
            'Functions',
            'Create reusable functions with parameters and return values.',
            'const score = (correct, total) => correct / total * 100;',
          ],
          [
            'DOM & Events',
            'Respond to user actions and update page content.',
            'button.addEventListener("click", () => panel.hidden = false);',
          ],
        ],
        assignment: [
          'Interactive Registration Form',
          'Validate user input, show useful errors, and display a success state without reloading.',
        ],
      },
      {
        title: 'Building Interactive Websites',
        topic: 'Web Integration',
        lessons: [
          [
            'Form Validation',
            'Combine HTML constraints and JavaScript validation.',
            'Check required values before accepting a submission.',
          ],
          [
            'Navigation & Components',
            'Build reusable navigation and interactive components.',
            'Create a responsive menu that supports keyboard navigation.',
          ],
        ],
        assignment: [
          'Responsive Course Landing Page',
          'Combine HTML, CSS, and JavaScript into a polished course landing page.',
        ],
      },
      {
        title: 'Final Project',
        topic: 'Portfolio Project',
        lessons: [
          [
            'Portfolio Planning',
            'Define sections, content hierarchy, and responsive wireframes.',
            'Plan Home, About, Skills, Projects, and Contact sections.',
          ],
          [
            'Build & Review',
            'Implement, test, and improve the portfolio.',
            'Test accessibility, responsiveness, links, and form validation.',
          ],
        ],
        assignment: [
          'Personal Portfolio Website',
          'Submit a live URL or repository containing a responsive, accessible, interactive portfolio.',
        ],
      },
    ],
  },
  python: {
    id: 'python',
    icon: '🐍',
    color: 'python-cover',
    title: 'Python Fundamentals',
    summary: 'Learn programming logic and build a useful Python mini application.',
    hours: 30,
    rating: '4.8',
    project: 'Python Mini Application',
    modules: [
      {
        title: 'Getting Started',
        topic: 'Python Basics',
        lessons: [
          [
            'Python & Your First Program',
            'Understand Python syntax and run a first program.',
            'print("Hello SkillUp!")',
          ],
          [
            'Input and Output',
            'Read user input and format useful output.',
            'name = input("Your name: ")\nprint(f"Welcome, {name}!")',
          ],
        ],
        assignment: [
          'Personal Greeting Program',
          'Ask for a name, course, and goal, then print a formatted welcome message.',
        ],
      },
      {
        title: 'Variables & Data Types',
        topic: 'Data Types',
        lessons: [
          [
            'Variables and Operators',
            'Use numbers, strings, booleans, and arithmetic operators.',
            'total = price * quantity',
          ],
          [
            'Working with Strings',
            'Transform and format textual data.',
            'course = "python"\nprint(course.title())',
          ],
        ],
        assignment: [
          'Simple Bill Calculator',
          'Accept item price and quantity, then calculate subtotal, tax, and total.',
        ],
      },
      {
        title: 'Decision Making',
        topic: 'Conditions',
        lessons: [
          [
            'If, Elif & Else',
            'Write programs that make decisions.',
            'if score >= 90:\n    print("Excellent")\nelif score >= 60:\n    print("Pass")\nelse:\n    print("Review")',
          ],
          [
            'Logical Operators',
            'Combine multiple conditions safely.',
            'eligible = age >= 18 and has_id',
          ],
        ],
        assignment: [
          'Grade Calculator',
          'Convert a numeric score into a grade and helpful feedback.',
        ],
      },
      {
        title: 'Loops',
        topic: 'Loops',
        lessons: [
          [
            'For Loops & Range',
            'Repeat operations over sequences and ranges.',
            'for number in range(1, 6):\n    print(number)',
          ],
          [
            'While, Break & Continue',
            'Control repetition with conditions.',
            'while attempts < 3:\n    attempts += 1',
          ],
        ],
        assignment: [
          'Number Guessing Game',
          'Use a loop, limited attempts, hints, and a clear win/lose state.',
        ],
      },
      {
        title: 'Functions & Data Structures',
        topic: 'Functions',
        lessons: [
          [
            'Functions & Parameters',
            'Create reusable behavior with clear inputs and outputs.',
            'def average(scores):\n    return sum(scores) / len(scores)',
          ],
          [
            'Lists, Tuples, Sets & Dictionaries',
            'Choose collections based on ordering, mutability, and uniqueness.',
            'student = {"name": "Maya", "scores": [82, 91]}',
          ],
        ],
        assignment: [
          'Student Record Manager',
          'Store student records and implement add, search, update, and average functions.',
        ],
      },
      {
        title: 'Final Project',
        topic: 'Python Project',
        lessons: [
          [
            'Project Design',
            'Break an application into data, functions, and user flows.',
            'Choose Expense Tracker, Quiz Application, or Student Grade Calculator.',
          ],
          [
            'Testing & Refinement',
            'Test normal inputs, boundaries, and invalid values.',
            'Document test cases before final submission.',
          ],
        ],
        assignment: [
          'Python Mini Application',
          'Build and submit an Expense Tracker, Quiz App, or Grade Calculator.',
        ],
      },
    ],
  },
  sql: {
    id: 'sql',
    icon: '💾',
    color: 'sql-cover',
    title: 'SQL & Database Fundamentals',
    summary: 'Design relational databases and confidently query real data.',
    hours: 24,
    rating: '4.8',
    project: 'Student Management Database',
    modules: [
      {
        title: 'Database Concepts',
        topic: 'Database Basics',
        lessons: [
          [
            'DBMS & RDBMS',
            'Understand tables, rows, columns, schemas, and relational systems.',
            'A students table stores one student per row and one property per column.',
          ],
          [
            'Keys & Relationships',
            'Use primary and foreign keys to connect reliable data.',
            'student_id uniquely identifies a student; course_id links enrollment to a course.',
          ],
        ],
        assignment: [
          'Design a College Schema',
          'Draw tables and keys for students, courses, and enrollments.',
        ],
      },
      {
        title: 'SQL Basics',
        topic: 'SQL Basics',
        lessons: [
          [
            'Create Tables',
            'Define tables with suitable columns and constraints.',
            'CREATE TABLE students (id INT PRIMARY KEY, name VARCHAR(50));',
          ],
          [
            'CRUD Operations',
            'Create, read, update, and delete records.',
            "INSERT INTO students VALUES (1, 'Maya');\nSELECT * FROM students;",
          ],
        ],
        assignment: [
          'Create a Student Database',
          'Write CREATE and INSERT statements for at least three related tables.',
        ],
      },
      {
        title: 'Querying Data',
        topic: 'Queries',
        lessons: [
          [
            'Filtering & Sorting',
            'Use WHERE, LIKE, IN, and ORDER BY.',
            "SELECT * FROM students WHERE course = 'CSE' ORDER BY name;",
          ],
          [
            'Grouping & Aggregates',
            'Summarize data using GROUP BY and aggregate functions.',
            'SELECT course, COUNT(*) FROM students GROUP BY course;',
          ],
        ],
        assignment: [
          'Student Insights Report',
          'Write six queries covering filters, sorting, grouping, and aggregates.',
        ],
      },
      {
        title: 'Relationships & Joins',
        topic: 'Joins',
        lessons: [
          [
            'Inner & Outer Joins',
            'Combine related rows and understand unmatched data.',
            'SELECT s.name, c.title FROM students s INNER JOIN courses c ON s.course_id=c.id;',
          ],
          [
            'Multi-table Queries',
            'Join several tables using clear aliases and conditions.',
            'Join students, enrollments, and courses to build a transcript view.',
          ],
        ],
        assignment: [
          'Enrollment Report',
          'Create queries using INNER and LEFT joins to find enrollment and missing-data cases.',
        ],
      },
      {
        title: 'Database Project',
        topic: 'Database Project',
        lessons: [
          [
            'Model the Database',
            'Normalize entities and define constraints.',
            'Plan users, products, orders, and order_items for a store.',
          ],
          [
            'Build & Demonstrate',
            'Create schema, sample data, and useful reports.',
            'Include at least ten records and eight meaningful queries.',
          ],
        ],
        assignment: [
          'Student or Store Database',
          'Submit schema, sample data, CRUD operations, joins, and a short explanation.',
        ],
      },
    ],
  },
  ml: {
    id: 'ml',
    icon: '🤖',
    color: 'ml-cover',
    title: 'Introduction to AI & Machine Learning',
    summary: 'Understand how machines learn and build a beginner prediction system.',
    hours: 32,
    rating: '4.9',
    project: 'Student Score Predictor',
    modules: [
      {
        title: 'What is AI?',
        topic: 'AI Basics',
        lessons: [
          [
            'AI, ML & Deep Learning',
            'Distinguish AI, machine learning, and deep learning.',
            'AI is the broad goal; ML learns patterns from data; deep learning uses layered neural networks.',
          ],
          [
            'Real-world Applications',
            'Recognize responsible AI applications and limitations.',
            'Recommendation, fraud detection, accessibility, and forecasting are common applications.',
          ],
        ],
        assignment: [
          'AI Around Us',
          'Research three AI applications and describe their inputs, outputs, benefits, and risks.',
        ],
      },
      {
        title: 'How Machines Learn',
        topic: 'ML Basics',
        lessons: [
          [
            'Datasets, Features & Labels',
            'Describe the parts of a supervised learning dataset.',
            'House size and rooms are features; house price is the label.',
          ],
          [
            'Training, Testing & Prediction',
            'Explain why models are evaluated on unseen data.',
            'Train on one subset and measure generalization on a separate test set.',
          ],
        ],
        assignment: [
          'Frame a Prediction Problem',
          'Define a prediction goal, features, label, and data collection plan.',
        ],
      },
      {
        title: 'Types of Machine Learning',
        topic: 'ML Types',
        lessons: [
          [
            'Supervised & Unsupervised',
            'Choose learning types based on labels and goals.',
            'Classification uses labels; clustering discovers groups without labels.',
          ],
          [
            'Reinforcement Learning',
            'Understand agents, environments, actions, and rewards.',
            'An agent learns actions that maximize long-term reward.',
          ],
        ],
        assignment: [
          'Classify ML Scenarios',
          'Classify eight real-world problems as supervised, unsupervised, or reinforcement learning.',
        ],
      },
      {
        title: 'Basic Algorithms',
        topic: 'Algorithms',
        lessons: [
          [
            'Regression & Classification',
            'Understand linear/logistic regression and decision boundaries.',
            'Linear regression predicts a number; logistic regression estimates class probability.',
          ],
          [
            'Trees, KNN & Clustering',
            'Compare interpretable trees, neighbor methods, and clustering.',
            'KNN predicts using nearby labeled examples.',
          ],
        ],
        assignment: [
          'Algorithm Selection',
          'Select a suitable algorithm for five scenarios and justify each choice.',
        ],
      },
      {
        title: 'Build a Simple Model',
        topic: 'Model Building',
        lessons: [
          [
            'Pandas & Data Preparation',
            'Load, inspect, clean, and select data.',
            'df = pandas.read_csv("students.csv")',
          ],
          [
            'Train & Evaluate',
            'Split data, train a model, and interpret an evaluation metric.',
            'X_train, X_test, y_train, y_test = train_test_split(X, y)',
          ],
        ],
        assignment: [
          'First ML Notebook',
          'Prepare a small dataset, train a baseline model, and report its metric.',
        ],
      },
      {
        title: 'Mini Project',
        topic: 'Prediction Project',
        lessons: [
          [
            'Student Score Predictor',
            'Predict score using study hours, attendance, and previous marks.',
            'Inputs → trained model → Predicted Score: 78%',
          ],
          [
            'Review & Responsible Use',
            'Document limitations, bias risks, and possible improvements.',
            'Explain where predictions may fail and avoid high-stakes automatic decisions.',
          ],
        ],
        assignment: [
          'Prediction System',
          'Submit a working predictor, evaluation, findings, and limitations.',
        ],
      },
    ],
  },
};
