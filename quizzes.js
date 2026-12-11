// Generated quizzes are graded on the server. Built-in practice stays device-local.
let adaptiveQuiz = null;
let quizRequestVersion = 0;

function getQuizHistory() {
  try {
    return JSON.parse(localStorage.getItem(learnerKey('adaptive_history_v3'))) || [];
  } catch {
    return [];
  }
}

function quizAnalytics() {
  const history = getQuizHistory();
  const topics = new Map();
  let total = 0;
  let correct = 0;
  for (const run of history) {
    for (const answer of run.answers) {
      const key = `${run.course}:${answer.topic}`;
      const entry = topics.get(key) || {
        topic: answer.topic,
        course: run.course,
        correct: 0,
        attempts: 0,
      };
      entry.attempts += 1;
      entry.correct += answer.correct ? 1 : 0;
      topics.set(key, entry);
      total += 1;
      correct += answer.correct ? 1 : 0;
    }
  }
  const ranked = [...topics.values()]
    .map((entry) => ({
      ...entry,
      accuracy: Math.round((entry.correct / entry.attempts) * 100),
    }))
    .sort((a, b) => a.accuracy - b.accuracy);
  return {
    history,
    ranked,
    total,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    weak: ranked.filter((topic) => topic.accuracy < 70),
  };
}

function renderQuizHome() {
  const analytics = quizAnalytics();
  const signedIn = Boolean(getSession()?.id);
  const weakCards = analytics.weak
    .map(
      (entry) => /* HTML */ `
        <article>
          <span>${entry.accuracy}%</span>
          <div>
            <b>${escapeHtml(entry.topic)}</b>
            <small
              >${escapeHtml(courseCatalog[entry.course]?.title || entry.course)}</small
            >
            <small>${entry.attempts} answers analyzed</small>
          </div>
          <button
            class="start-adaptive"
            data-course="${escapeHtml(entry.course)}"
            data-mode="weak"
            data-topic="${escapeHtml(entry.topic)}"
          >
            Practice now
          </button>
        </article>
      `,
    )
    .join('');
  const courseCards = Object.values(courseCatalog)
    .map(
      (course) => /* HTML */ `
        <article>
          <div class="quiz-course-icon ${course.id}">${course.icon}</div>
          <div>
            <h3>${escapeHtml(course.title)}</h3>
            <p>${course.modules.map((module) => escapeHtml(module.topic)).join(' · ')}</p>
            <small
              >${signedIn ? '5 new AI-generated questions' : 'Built-in practice · local only'}</small
            >
          </div>
          <button class="start-adaptive" data-course="${course.id}">
            ${signedIn ? 'Generate quiz' : 'Start practice'}
          </button>
        </article>
      `,
    )
    .join('');
  const topicRows = analytics.ranked
    .map(
      (entry) => /* HTML */ `
        <div class="topic-row">
          <b>${escapeHtml(entry.topic)}</b>
          <div class="progress"><i style="width: ${entry.accuracy}%"></i></div>
          <span>${entry.accuracy}%</span>
        </div>
      `,
    )
    .join('');
  return /* HTML */ `
    <div class="adaptive-banner">
      <div>
        <span>${signedIn ? 'PERSONALIZED QUIZZES' : 'BUILT-IN PRACTICE'}</span>
        <h2>
          ${analytics.total ? 'Practice what needs attention' : 'Find your starting point'}
        </h2>
        <p>
          ${
            signedIn
              ? 'New questions use your course lessons and saved results. Follow-up practice targets weak topics, with difficulty adjusted between quizzes.'
              : 'Try the built-in questions, or log in to generate new quizzes and save your results across devices.'
          }
        </p>
      </div>
      <div class="adaptive-score">
        <b>${analytics.total ? analytics.accuracy + '%' : '—'}</b>
        <small>Overall accuracy</small>
      </div>
    </div>
    ${
      weakCards
        ? /* HTML */ `
            <section class="weak-section">
              <h2>Topics to strengthen</h2>
              <p>
                Generated follow-up quizzes contain 10 questions, with 70% on weak topics.
              </p>
              <div class="weak-grid">${weakCards}</div>
            </section>
          `
        : ''
    }
    <div class="section-title">
      <h2>Choose a quiz</h2>
      <span>${analytics.history.length} completed</span>
    </div>
    <div class="quiz-course-grid">${courseCards}</div>
    ${
      topicRows
        ? /* HTML */ `<section class="topic-analysis">
            <h2>Topic performance</h2>
            ${topicRows}
          </section>`
        : ''
    }
  `;
}

function showQuizHome() {
  quizRequestVersion += 1;
  adaptiveQuiz = null;
  $('#featureContent').innerHTML = renderQuizHome();
  bindFeatureActions();
}

function invalidateQuiz() {
  quizRequestVersion += 1;
  adaptiveQuiz = null;
}

async function startAdaptiveQuiz(course, mode = 'normal', topic) {
  if (!Object.hasOwn(courseCatalog, course)) return;
  const requestVersion = ++quizRequestVersion;
  const user = getSession();
  adaptiveQuiz = null;
  if (!user?.id) {
    startLocalQuiz(course, mode, topic);
    return;
  }
  $('#featureContent').innerHTML = /* HTML */ `
    <section class="quiz-box quiz-status" role="status" aria-live="polite">
      <h2>Creating your quiz…</h2>
      <p>
        Building new questions from your lessons and saved topic performance. This may
        take a minute.
      </p>
      <button id="cancelQuiz" class="outline-btn">Back to quizzes</button>
    </section>
  `;
  $('#cancelQuiz').onclick = showQuizHome;
  try {
    const quiz = await SkillUpBackend.generateQuiz({
      courseId: course,
      mode,
      topic,
      questionCount: mode === 'weak' ? 10 : 5,
    });
    if (requestVersion !== quizRequestVersion || user.id !== getSession()?.id) return;
    adaptiveQuiz = {
      ...quiz,
      source: 'generated',
      owner: user.id,
      index: 0,
      selections: Array(quiz.questions.length).fill(null),
      submitting: false,
    };
    renderAdaptiveQuestion();
  } catch (error) {
    if (requestVersion !== quizRequestVersion || user.id !== getSession()?.id) return;
    $('#featureContent').innerHTML = /* HTML */ `
      <section class="quiz-box quiz-status" role="alert">
        <h2>Quiz generation is unavailable</h2>
        <p>${escapeHtml(error.message)}</p>
        <div class="result-actions">
          <button id="retryQuiz" class="gradient-btn">Try again</button>
          <button id="localQuiz" class="outline-btn">Use built-in practice</button>
          <button id="backToQuizzes" class="outline-btn">Back</button>
        </div>
        <p>
          Built-in practice is not AI-generated and is not saved to your cloud record.
        </p>
      </section>
    `;
    $('#retryQuiz').onclick = () => startAdaptiveQuiz(course, mode, topic);
    $('#localQuiz').onclick = () => startLocalQuiz(course, mode, topic);
    $('#backToQuizzes').onclick = showQuizHome;
  }
}

function startLocalQuiz(course, mode, topic) {
  const bank = [...(quizBank[course] || [])];
  const target =
    topic || quizAnalytics().weak.find((entry) => entry.course === course)?.topic;
  const extras = target ? targetedPracticeBank[target] || [] : [];
  const seen = new Set();
  const unique = [...extras, ...bank].filter((question) => {
    if (seen.has(question.q)) return false;
    seen.add(question.q);
    return mode !== 'topic' || question.topic === target;
  });
  unique.sort((a, b) => Number(b.topic === target) - Number(a.topic === target));
  const questions = unique.slice(0, mode === 'weak' ? 10 : 5);
  if (!questions.length) {
    $('#featureContent').innerHTML = /* HTML */ `
      <section class="quiz-box quiz-status">
        <h2>No built-in questions for this topic</h2>
        <p>
          Log in and use AI generation for a quiz on
          ${escapeHtml(target || 'this topic')}.
        </p>
        <button id="backToQuizzes" class="outline-btn">Back to quizzes</button>
      </section>
    `;
    $('#backToQuizzes').onclick = showQuizHome;
    return;
  }
  adaptiveQuiz = {
    course,
    mode,
    target,
    source: 'built-in',
    owner: getSession()?.id || null,
    questions,
    index: 0,
    selections: Array(questions.length).fill(null),
    submitting: false,
  };
  renderAdaptiveQuestion();
}

function renderAdaptiveQuestion() {
  const state = adaptiveQuiz;
  if (!state) return;
  const question = state.questions[state.index];
  const selected = state.selections[state.index];
  const options = question.options
    .map(
      (option, index) => /* HTML */ `
        <button
          type="button"
          data-index="${index}"
          class="${selected === index ? 'selected' : ''}"
          aria-pressed="${selected === index}"
        >
          <i>${String.fromCharCode(65 + index)}</i>
          <span>${escapeHtml(option)}</span>
        </button>
      `,
    )
    .join('');
  $('#featureContent').innerHTML = /* HTML */ `
    <div class="quiz-run-head">
      <button id="exitQuiz">← Exit quiz</button>
      <div>
        <b
          >${escapeHtml(state.course.toUpperCase())} ·
          ${state.source === 'generated' ? 'AI QUIZ' : 'BUILT-IN PRACTICE'}</b
        >
        <small>Question ${state.index + 1} of ${state.questions.length}</small>
      </div>
      <span>Difficulty ${question.level}</span>
    </div>
    <div class="quiz-run-progress">
      <i style="width: ${(state.index / state.questions.length) * 100}%"></i>
    </div>
    <section class="quiz-box adaptive-question">
      <div class="question-meta"><span>${escapeHtml(question.topic)}</span></div>
      <h3>${escapeHtml(question.q)}</h3>
      <div class="quiz-options" role="group" aria-label="Answer options">${options}</div>
      <p>Choose one answer. Explanations appear after you submit the whole quiz.</p>
      <p id="quizError" role="alert"></p>
      <div class="result-actions">
        <button
          id="previousQuestion"
          class="outline-btn"
          ${state.index === 0 ? 'disabled' : ''}
        >
          Previous
        </button>
        <button
          id="nextQuestion"
          class="gradient-btn"
          ${selected === null ? 'disabled' : ''}
        >
          ${state.index === state.questions.length - 1 ? 'Submit quiz' : 'Next question →'}
        </button>
      </div>
    </section>
  `;
  $$('.quiz-options button').forEach((button) => {
    button.onclick = () => submitAdaptiveAnswer(Number(button.dataset.index));
  });
  $('#exitQuiz').onclick = () => {
    if (window.confirm('Exit this quiz? Your unfinished answers will not be saved.'))
      showQuizHome();
  };
  $('#previousQuestion').onclick = () => {
    state.index -= 1;
    renderAdaptiveQuestion();
  };
  $('#nextQuestion').onclick = nextAdaptiveQuestion;
}

function submitAdaptiveAnswer(index) {
  const state = adaptiveQuiz;
  if (!state || state.submitting || !Number.isInteger(index) || index < 0 || index > 3)
    return;
  state.selections[state.index] = index;
  $$('.quiz-options button').forEach((button, option) => {
    button.classList.toggle('selected', option === index);
    button.setAttribute('aria-pressed', String(option === index));
  });
  $('#nextQuestion').disabled = false;
}

function nextAdaptiveQuestion() {
  const state = adaptiveQuiz;
  if (!state || state.submitting || state.selections[state.index] === null) return;
  if (state.index === state.questions.length - 1) {
    finishAdaptiveQuiz();
    return;
  }
  state.index += 1;
  renderAdaptiveQuestion();
}

async function finishAdaptiveQuiz() {
  const state = adaptiveQuiz;
  if (!state || state.submitting || state.selections.some((choice) => choice === null))
    return;
  if (state.owner !== (getSession()?.id || null)) {
    showQuizHome();
    showToast('Your account changed. Please start a new quiz.');
    return;
  }
  state.submitting = true;
  $$('#featureContent button').forEach((button) => {
    button.disabled = true;
  });
  $('#nextQuestion').textContent = 'Saving and analyzing…';
  try {
    const result =
      state.source === 'generated'
        ? await SkillUpBackend.submitQuiz(state.id, state.selections)
        : localQuizResult(state);
    if (state !== adaptiveQuiz || state.owner !== (getSession()?.id || null)) return;
    if (state.source === 'generated' || !state.owner) {
      const history = getQuizHistory().filter(
        (run) => !result.id || run.id !== result.id,
      );
      history.push(result);
      localStorage.setItem(learnerKey('adaptive_history_v3'), JSON.stringify(history));
      // The server already wrote generated activity. Cache it without a second insert.
      const activity = getActivity();
      activity.push({
        type: 'quiz',
        courseId: state.course,
        topic: state.target,
        date: result.date,
      });
      localStorage.setItem(learnerKey('activity_v2'), JSON.stringify(activity));
      updateDashboard();
    }
    renderQuizResult(result);
  } catch (error) {
    if (state !== adaptiveQuiz) return;
    state.submitting = false;
    renderAdaptiveQuestion();
    $('#quizError').textContent = error.message;
    $('#nextQuestion').textContent = 'Retry submission';
  }
}

function localQuizResult(state) {
  const answers = state.questions.map((question, index) => ({
    topic: question.topic,
    level: question.level,
    correct: state.selections[index] === question.answer,
    selectedOption: state.selections[index],
    correctOption: question.answer,
    question: question.q,
    options: question.options,
    explanation: question.explain,
  }));
  return {
    id: crypto.randomUUID(),
    course: state.course,
    source: 'built-in',
    date: new Date().toISOString(),
    score: Math.round(
      (answers.filter((answer) => answer.correct).length / answers.length) * 100,
    ),
    answers,
  };
}

function renderQuizResult(result) {
  const topicScores = new Map();
  for (const answer of result.answers) {
    const score = topicScores.get(answer.topic) || { correct: 0, total: 0 };
    score.total += 1;
    score.correct += answer.correct ? 1 : 0;
    topicScores.set(answer.topic, score);
  }
  const weak = [...topicScores.entries()]
    .filter(([, score]) => score.correct / score.total < 0.7)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total);
  const target = weak[0]?.[0];
  const review = result.answers
    .map(
      (answer, index) => /* HTML */ `
        <details class="quiz-review">
          <summary>
            ${answer.correct ? '✓' : '✗'} ${index + 1}. ${escapeHtml(answer.question)}
          </summary>
          <p>Your answer: ${escapeHtml(answer.options[answer.selectedOption])}</p>
          <p>Correct answer: ${escapeHtml(answer.options[answer.correctOption])}</p>
          <p>${escapeHtml(answer.explanation)}</p>
        </details>
      `,
    )
    .join('');
  $('#featureContent').innerHTML = /* HTML */ `
    <section class="quiz-result">
      <div class="result-ring" style="--score: ${result.score}">
        <b>${result.score}%</b>
      </div>
      <span
        >${result.source === 'generated' ? 'SAVED TO YOUR ACCOUNT' : 'BUILT-IN PRACTICE · NOT CLOUD-SAVED'}</span
      >
      <h2>${target ? 'Your next practice plan is ready' : 'Great work on this quiz!'}</h2>
      <p>
        ${
          target
            ? `Focus next on ${escapeHtml(target)}. Your next generated quiz uses your saved topic performance.`
            : 'No topic was below 70% in this attempt. Try a fresh quiz to keep learning.'
        }
      </p>
      <div class="result-actions">
        <button id="followupQuiz" class="gradient-btn">
          ${target ? 'Generate weak-topic practice' : 'Start a fresh quiz'}
        </button>
        <button id="backToQuizzes" class="outline-btn">Back to quizzes</button>
      </div>
    </section>
    <section class="topic-analysis">
      <h2>Review your answers</h2>
      ${review}
    </section>
  `;
  $('#followupQuiz').onclick = () =>
    startAdaptiveQuiz(result.course, target ? 'weak' : 'normal', target);
  $('#backToQuizzes').onclick = showQuizHome;
}
