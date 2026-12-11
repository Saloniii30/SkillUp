export function buildQuizPlan(course, mastery, mode, requestedTopic, count) {
  if (!['normal', 'topic', 'weak'].includes(mode)) {
    throw new Error('Choose a valid quiz mode.');
  }
  if (!Number.isInteger(count) || count < 5 || count > 10) {
    throw new Error('A quiz must contain between 5 and 10 questions.');
  }
  const topics = course.modules.map((module) => module.topic);
  if (requestedTopic && !topics.includes(requestedTopic)) {
    throw new Error('That topic is not in this course.');
  }
  if (mode === 'topic' && !requestedTopic) {
    throw new Error('Choose a topic first.');
  }
  const accuracy = (row) =>
    row.total_answers > 0 ? row.correct_answers / row.total_answers : 1;
  const weak = mastery
    .filter((row) => topics.includes(row.topic) && accuracy(row) < 0.7)
    .sort((a, b) => accuracy(a) - accuracy(b));
  const targets =
    mode === 'topic'
      ? [requestedTopic]
      : mode === 'weak'
        ? weak.map((row) => row.topic)
        : [];
  if (mode === 'weak' && requestedTopic && targets.includes(requestedTopic)) {
    targets.splice(targets.indexOf(requestedTopic), 1);
    targets.unshift(requestedTopic);
  }
  const focusCount =
    mode === 'topic' ? count : targets.length ? Math.ceil(count * 0.7) : 0;
  const reviewTopics = topics.filter((topic) => !targets.includes(topic));
  const review = reviewTopics.length ? reviewTopics : topics;
  const slots = Array.from({ length: count }, (_, index) => {
    const topic =
      index < focusCount
        ? targets[index % targets.length]
        : review[(index - focusCount) % review.length];
    const row = mastery.find((item) => item.topic === topic);
    const score = row ? accuracy(row) : null;
    const difficulty = score === null || score < 0.5 ? 1 : score < 0.8 ? 2 : 3;
    return { topic, difficulty };
  });
  return { slots, weakTopics: weak.map((row) => row.topic), focusCount };
}

export function validateQuestions(questions, slots, previous = []) {
  if (!Array.isArray(questions) || questions.length !== slots.length) {
    throw new Error('The AI returned an incomplete quiz. Please try again.');
  }
  const normalize = (text) => text.trim().toLowerCase().replace(/\s+/g, ' ');
  const seen = new Set(previous.map(normalize));
  questions.forEach((question, index) => {
    const validText = (value, limit) =>
      typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
    if (
      !question ||
      question.topic !== slots[index].topic ||
      question.difficulty !== slots[index].difficulty ||
      !validText(question.question, 1500) ||
      !validText(question.explanation, 2000) ||
      !Array.isArray(question.options) ||
      question.options.length !== 4 ||
      !question.options.every((option) => validText(option, 800)) ||
      new Set(question.options.map(normalize)).size !== 4 ||
      !Number.isInteger(question.correctOption) ||
      question.correctOption < 0 ||
      question.correctOption > 3
    ) {
      throw new Error('The AI returned an invalid question. Please try again.');
    }
    const key = normalize(question.question);
    if (seen.has(key)) {
      throw new Error('The AI repeated a recent question. Please generate another quiz.');
    }
    seen.add(key);
  });
  return questions;
}

export function publicQuiz(row) {
  return {
    id: row.id,
    course: row.course_id,
    mode: row.mode,
    target: row.target_topic,
    questions: row.questions.map((question, index) => ({
      id: String(index),
      topic: question.topic,
      level: question.difficulty,
      q: question.question,
      options: question.options,
    })),
  };
}
