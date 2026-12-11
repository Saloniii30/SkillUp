import test from 'node:test';
import assert from 'node:assert/strict';
import '../supabase/functions/_shared/course-catalog.js';
import {
  buildQuizPlan,
  publicQuiz,
  validateQuestions,
} from '../supabase/functions/_shared/quiz-logic.js';

const course = globalThis.SkillUpCourses.python;
const mastery = [
  { topic: 'Functions', correct_answers: 1, total_answers: 5 },
  { topic: 'Data Types', correct_answers: 5, total_answers: 5 },
];

test('weak follow-up allocates seven of ten slots to weaknesses', () => {
  const plan = buildQuizPlan(course, mastery, 'weak', 'Functions', 10);
  assert.equal(plan.slots.filter((slot) => slot.topic === 'Functions').length, 7);
  assert.equal(plan.slots[0].difficulty, 1);
  assert.equal(plan.slots.find((slot) => slot.topic === 'Data Types').difficulty, 3);
});

test('every topic quiz stays within the requested module', () => {
  for (const course of Object.values(globalThis.SkillUpCourses)) {
    for (const module of course.modules) {
      const plan = buildQuizPlan(course, [], 'topic', module.topic, 5);
      assert.equal(plan.slots.length, 5);
      assert.ok(plan.slots.every((slot) => slot.topic === module.topic));
    }
  }
});

test('new and strong learners are not falsely marked weak', () => {
  assert.deepEqual(buildQuizPlan(course, [], 'normal', undefined, 5).weakTopics, []);
  const strong = [{ topic: 'Functions', correct_answers: 4, total_answers: 4 }];
  assert.deepEqual(buildQuizPlan(course, strong, 'weak', undefined, 10).weakTopics, []);
});

test('invalid counts, modes, and mismatched course topics are rejected', () => {
  assert.throws(() => buildQuizPlan(course, [], 'normal', undefined, 100));
  assert.throws(() => buildQuizPlan(course, [], 'other', undefined, 5));
  assert.throws(() => buildQuizPlan(course, [], 'topic', 'HTML', 5));
});

function fixture() {
  return {
    topic: 'Functions',
    difficulty: 1,
    question: 'Which keyword defines a named Python function?',
    options: ['def', 'for', 'if', 'return'],
    correctOption: 0,
    explanation: 'Use def to define a named function.',
  };
}

test('validation rejects malformed, duplicated, and off-topic AI output', () => {
  const slots = [{ topic: 'Functions', difficulty: 1 }];
  assert.equal(validateQuestions([fixture()], slots).length, 1);
  assert.throws(() => validateQuestions([{ ...fixture(), correctOption: 4 }], slots));
  assert.throws(() => validateQuestions([{ ...fixture(), topic: 'HTML' }], slots));
  assert.throws(() =>
    validateQuestions([{ ...fixture(), options: ['a', 'a', 'c', 'd'] }], slots),
  );
  assert.throws(() => validateQuestions([fixture()], slots, [fixture().question]));
  assert.throws(() => validateQuestions([fixture(), fixture()], [...slots, ...slots]));
});

test('public quiz response never includes answers or explanations', () => {
  const result = publicQuiz({ id: 'test', course_id: 'python', questions: [fixture()] });
  assert.deepEqual(Object.keys(result.questions[0]).sort(), [
    'id',
    'level',
    'options',
    'q',
    'topic',
  ]);
  assert.equal(JSON.stringify(result).includes('correctOption'), false);
  assert.equal(JSON.stringify(result).includes('explanation'), false);
});
