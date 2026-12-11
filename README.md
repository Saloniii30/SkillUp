# SkillUp – AI-Powered Learning Platform

**Learn smarter. Practice better. Grow continuously.**

SkillUp is an AI-powered learning platform designed to make learning more interactive, accessible, and personalized. It combines structured learning resources, quizzes, and AI assistance to help students understand concepts, evaluate their knowledge, and improve their learning experience.

🔗 **Live Demo:** [View SkillUp](https://skillup-psi-ten.vercel.app/)  
💻 **GitHub Repository:** https://github.com/Saloniii30/SkillUp

---

## 🚀 Key Features

### 1. User Authentication
- User registration and login.
- Secure authentication using Supabase.
- User-specific learning experience.

### 2. Structured Learning Resources
- Organized learning content across different topics.
- Course and lesson-based learning.
- Track lesson completion and learning progress.

### 3. AI-Powered Chatbot
- Ask questions and get AI-generated responses.
- Get help understanding difficult concepts.
- Interactive learning assistance powered by Google Gemini.

### 4. AI Tutor
- AI-powered tutoring assistance.
- Uses learning context and available progress information.
- Helps learners get more relevant guidance while studying.

### 5. AI Quiz Generation
- Generate quizzes dynamically using AI.
- Questions are generated based on learning topics.
- Supports interactive knowledge assessment.

### 6. Quiz Evaluation and Results
- Submit quiz answers and receive evaluated results.
- Backend-based quiz grading.
- Store quiz results for learning progress and assessment.

### 7. Learning Progress Tracking
- Track completed lessons.
- Maintain learning-related progress information.
- Store quiz-topic mastery data to support personalized learning improvements.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Structure |
| CSS3 | Styling and responsive UI |
| JavaScript | Frontend functionality |
| Supabase | Authentication, database and backend services |
| Supabase Edge Functions | Server-side API logic |
| Google Gemini API | AI chatbot, tutoring and quiz generation |
| Vercel | Frontend deployment |
| Git & GitHub | Version control |

---

## 🏗️ Architecture

SkillUp follows a serverless architecture:

- **Frontend:** Static website built using HTML, CSS and JavaScript, hosted on Vercel.
- **Backend:** Supabase Edge Functions handle authentication, AI requests, quiz generation and submission.
- **Database:** Supabase stores user-related learning data, lesson progress, quizzes and results.
- **AI Integration:** Google Gemini powers the AI-based learning features through secure server-side API calls.

API keys are stored as Supabase secrets rather than exposed in frontend code.

---

## ⚙️ Currently Working Features

The following features are implemented and deployed:

- [x] User registration and login
- [x] Structured learning content
- [x] Lesson progress tracking
- [x] AI chatbot integration
- [x] AI tutor integration
- [x] Dynamic AI quiz generation
- [x] Quiz submission and evaluation
- [x] Supabase database integration
- [x] Supabase Edge Function deployment
- [x] Vercel frontend deployment
- [x] Gemini API integration

---

## 🔮 Future Vision & Planned Improvements

SkillUp aims to evolve into a more personalized and intelligent learning ecosystem.

### 1. Adaptive Learning System
- Recommend lessons based on individual performance.
- Identify weak topics through quiz results.
- Adjust learning paths according to student progress.

### 2. Personalized Learning Recommendations
- Suggest what to study next.
- Recommend revision topics based on performance.
- Provide targeted practice for areas that need improvement.

### 3. Advanced Learning Analytics
- Visual dashboards for learning progress.
- Topic-wise performance analysis.
- Quiz history and improvement trends.

### 4. Enhanced AI Tutor
- More context-aware responses.
- Step-by-step explanations.
- Personalized revision and practice suggestions.

### 5. Gamification
- Learning streaks.
- Achievement badges.
- Points and milestone-based rewards.

### 6. Expanded Learning Resources
- More courses and technical subjects.
- Additional practice questions.
- More interactive learning material.

---

## 💡 Why SkillUp?

Traditional learning platforms often focus on delivering content, while SkillUp aims to combine learning, practice, assessment, and AI assistance in one place.

The long-term goal is to move beyond static course delivery towards a system that understands learner progress and helps students decide **what to learn, how to practice, and where to improve.**

---

## 👩‍💻 Getting Started

To run SkillUp locally:

### 1. Clone the repository

```bash
git clone https://github.com/Saloniii30/SkillUp.git
```

### 2. Navigate to the project

```bash
cd SkillUp
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Configure the required Supabase and Gemini credentials using the appropriate local environment setup. Never commit API keys or secret credentials to GitHub.

### 5. Build the project

```bash
npm run build
```

### 6. Run locally

```bash
npm run dev
```

---

## 🤝 Contributions

Suggestions, feedback, and contributions are welcome! The project will continue evolving with improvements to its AI capabilities, learning experience, and overall platform functionality.

---

## 🌱 Project Vision

**SkillUp is not just about completing courses. It is about building a learning experience that helps every student understand better, practice consistently, and grow independently.**

*Learn. Practice. Improve. Repeat.*
