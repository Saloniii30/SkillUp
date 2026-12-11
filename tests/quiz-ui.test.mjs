import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { runInContext } from 'node:vm';

const page = await readFile('index.html', 'utf8');
const files = ['supabase/functions/_shared/course-catalog.js', 'quizzes.js', 'app.js'];
const sources = await Promise.all(files.map((file) => readFile(file, 'utf8')));
const user = { id: 'learner-1', name: 'Test Learner', email: 'test@example.com' };

async function setup(overrides = {}) {
  const dom = new JSDOM(page, {
    url: 'http://localhost:4173',
    runScripts: 'outside-only',
  });
  dom.window.SkillUpBackend = {
    currentUser: async () => null,
    hydrate: async () => {},
    ...overrides,
  };
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  await new Promise((resolve) => setImmediate(resolve));
  return dom;
}

function generatedQuiz() {
  return {
    id: 'quiz-1',
    course: 'python',
    mode: 'normal',
    questions: Array.from({ length: 5 }, (_, index) => ({
      id: String(index),
      topic: 'Functions',
      level: 1,
      q: '<img src=x onerror=alert(1)> is text, not markup',
      options: ['<script>example</script>', 'B', 'C', 'D'],
    })),
  };
}

test('generated quiz buttons submit once, render safely, and show verified results', async () => {
  let submitted = 0;
  const dom = await setup({
    generateQuiz: async () => generatedQuiz(),
    submitQuiz: async (id, selections) => {
      submitted += 1;
      assert.equal(id, 'quiz-1');
      assert.deepEqual([...selections], [0, 0, 0, 0, 0]);
      return {
        id,
        course: 'python',
        source: 'generated',
        date: new Date().toISOString(),
        score: 100,
        answers: generatedQuiz().questions.map((question) => ({
          topic: question.topic,
          level: 1,
          correct: true,
          question: question.q,
          options: question.options,
          selectedOption: 0,
          correctOption: 0,
          explanation: 'A is correct.',
        })),
      };
    },
  });
  try {
    const w = dom.window;
    w.setSession(user);
    w.openFeature('quizzes');
    await w.startAdaptiveQuiz('python');
    assert.equal(w.document.querySelector('#featureContent img'), null);
    assert.equal(w.document.querySelector('#featureContent script'), null);
    assert.equal(w.document.querySelector('#nextQuestion').disabled, true);
    for (let index = 0; index < 5; index += 1) {
      w.document.querySelector('.quiz-options button').click();
      if (index < 4) w.document.querySelector('#nextQuestion').click();
    }
    await Promise.all([w.finishAdaptiveQuiz(), w.finishAdaptiveQuiz()]);
    assert.equal(submitted, 1);
    assert.match(
      w.document.querySelector('#featureContent').textContent,
      /SAVED TO YOUR ACCOUNT/,
    );
    assert.doesNotMatch(
      w.document.querySelector('#featureContent').textContent,
      /Focus next/,
    );
    assert.equal(w.getQuizHistory().length, 1);
    assert.equal(w.quizAnalytics().weak.length, 0);
  } finally {
    dom.window.close();
  }
});

test('generation failure offers an explicit fallback, never pretending to be AI', async () => {
  const dom = await setup({
    generateQuiz: async () => {
      throw new Error('Not configured');
    },
  });
  try {
    const w = dom.window;
    w.setSession(user);
    w.openFeature('quizzes');
    await w.startAdaptiveQuiz('python');
    assert.match(
      w.document.querySelector('#featureContent').textContent,
      /Not configured/,
    );
    w.document.querySelector('#localQuiz').click();
    assert.match(
      w.document.querySelector('#featureContent').textContent,
      /BUILT-IN PRACTICE/,
    );
  } finally {
    dom.window.close();
  }
});

test('navigation ignores a late quiz response', async () => {
  let resolveQuiz;
  const dom = await setup({
    generateQuiz: () =>
      new Promise((resolve) => {
        resolveQuiz = resolve;
      }),
  });
  try {
    const w = dom.window;
    w.setSession(user);
    w.openFeature('quizzes');
    const pending = w.startAdaptiveQuiz('python');
    w.openFeature('explore');
    resolveQuiz(generatedQuiz());
    await pending;
    assert.equal(w.document.querySelector('#nextQuestion'), null);
    assert.ok(w.document.querySelector('.course-catalog'));
  } finally {
    dom.window.close();
  }
});

test('failed submission preserves selections and permits retry', async () => {
  const dom = await setup({
    generateQuiz: async () => generatedQuiz(),
    submitQuiz: async () => {
      throw new Error('Network unavailable');
    },
  });
  try {
    const w = dom.window;
    w.setSession(user);
    w.openFeature('quizzes');
    await w.startAdaptiveQuiz('python');
    for (let index = 0; index < 5; index += 1) {
      w.submitAdaptiveAnswer(2);
      if (index < 4) w.nextAdaptiveQuestion();
    }
    await w.finishAdaptiveQuiz();
    assert.match(
      w.document.querySelector('#quizError').textContent,
      /Network unavailable/,
    );
    assert.equal(
      w.document.querySelectorAll('.quiz-options button')[2].getAttribute('aria-pressed'),
      'true',
    );
    assert.equal(w.document.querySelector('#nextQuestion').disabled, false);
    assert.equal(w.getQuizHistory().length, 0);
  } finally {
    dom.window.close();
  }
});

test('chat errors are visible and lesson context is sent to the tutor', async () => {
  let payload;
  const dom = await setup({
    askTutor: async (body) => {
      payload = body;
      throw new Error('AI not configured');
    },
  });
  try {
    const w = dom.window;
    w.setSession(user);
    w.openFeature('explore');
    w.renderLesson('python', 0, 0);
    await w.sendTutorMessage('Explain this lesson');
    assert.equal(payload.courseId, 'python');
    assert.equal(payload.moduleIndex, 0);
    assert.match(
      w.document.querySelector('#floatingMessages').textContent,
      /AI not configured/,
    );
    assert.match(w.document.querySelector('#floatingMessages').textContent, /Retry/);
  } finally {
    dom.window.close();
  }
});
