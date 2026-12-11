const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const modal = $('#authModal');
const form = $('#authForm');
let authMode = 'login';
$('#demoLogin').textContent = 'Continue as guest';
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function openAuth(mode = 'login') {
  authMode = mode;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  updateAuthUI();
  setTimeout(() => $('#authEmail').focus(), 80);
}
function closeAuth() {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
  form.reset();
  $('#remember').checked = true;
}
function updateAuthUI() {
  const signup = authMode === 'signup';
  $('#authTitle').textContent = signup ? 'Create your account' : 'Welcome back';
  $('#authSubtitle').textContent = signup
    ? 'Start learning smarter today'
    : 'Continue your learning journey';
  $('.name-field').classList.toggle('hidden', !signup);
  $('#authName').required = signup;
  $('.submit-auth').textContent = signup ? 'Create account' : 'Log in';
  $('.auth-switch').innerHTML = signup
    ? 'Already have an account? <button type="button" data-switch>Log in</button>'
    : 'New to SkillUp? <button type="button" data-switch>Sign up free</button>';
  $$('.auth-tabs button').forEach((button) =>
    button.classList.toggle('active', button.dataset.tab === authMode),
  );
}
function setSession(user, remember = true) {
  if (getSession()?.id !== user.id) clearLearnerConversation();
  const target = remember ? localStorage : sessionStorage;
  localStorage.removeItem('skillup_session');
  sessionStorage.removeItem('skillup_session');
  target.setItem(
    'skillup_session',
    JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
    }),
  );
  renderSession();
  updateDashboard();
}
function getSession() {
  try {
    return JSON.parse(
      localStorage.getItem('skillup_session') ||
        sessionStorage.getItem('skillup_session'),
    );
  } catch {
    return null;
  }
}
function renderSession() {
  const user = getSession();
  $('#openAuth').classList.toggle('hidden', !!user);
  $('#profileButton').classList.toggle('hidden', !user);
  if (user) {
    const firstName = user.name.trim().split(' ')[0];
    $('#profileName').textContent = firstName;
    $('#avatar').textContent = firstName[0].toUpperCase();
    $('#profileEmail').textContent = user.email;
  } else {
    $('#profileMenu').classList.add('hidden');
  }
  updateDashboard();
}
$('#openAuth').addEventListener('click', () => openAuth());
$$('[data-close]').forEach((el) => el.addEventListener('click', closeAuth));
$('.auth-tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (!tab) return;
  authMode = tab.dataset.tab;
  updateAuthUI();
});
form.addEventListener('click', (event) => {
  if (!event.target.matches('[data-switch]')) return;
  authMode = authMode === 'login' ? 'signup' : 'login';
  updateAuthUI();
});
$('#togglePassword').addEventListener('click', (event) => {
  const input = $('#authPassword');
  input.type = input.type === 'password' ? 'text' : 'password';
  event.target.textContent = input.type === 'password' ? 'Show' : 'Hide';
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const email = $('#authEmail').value.trim().toLowerCase();
  const password = $('#authPassword').value;
  const submit = $('.submit-auth');
  submit.disabled = true;
  submit.textContent = authMode === 'signup' ? 'Creating account…' : 'Logging in…';
  try {
    let user;
    if (authMode === 'signup') {
      const result = await SkillUpBackend.signUp(
        $('#authName').value.trim(),
        email,
        password,
      );
      if (result.confirmationRequired) {
        closeAuth();
        showToast('Check your email to confirm your SkillUp account.');
        return;
      }
      user = result.user;
    } else {
      user = await SkillUpBackend.signIn(email, password);
    }

    if (!user) throw new Error('Supabase did not return a signed-in user.');
    setSession(user, $('#remember').checked);
    closeAuth();

    try {
      await SkillUpBackend.hydrate(user);
      updateDashboard();
      showToast(
        `${authMode === 'signup' ? 'Welcome to' : 'Welcome back to'} SkillUp, ${user.name.split(' ')[0]}!`,
      );
    } catch (error) {
      updateDashboard();
      showToast(`Signed in, but cloud progress could not load: ${error.message}`);
    }
  } catch (error) {
    showToast(error.message || 'Authentication failed. Please try again.');
  } finally {
    submit.disabled = false;
    updateAuthUI();
  }
});
$('#demoLogin').addEventListener('click', async () => {
  try {
    if (SkillUpBackend.client) await SkillUpBackend.signOut();
    localStorage.removeItem('skillup_session');
    sessionStorage.removeItem('skillup_session');
    clearLearnerConversation();
    closeAuth();
    closeFeature();
    renderSession();
    showToast('Guest practice stays on this device.');
  } catch (error) {
    showToast(error.message);
  }
});
$('#profileButton').addEventListener('click', () =>
  $('#profileMenu').classList.toggle('hidden'),
);
$('#logoutButton').addEventListener('click', async () => {
  try {
    await SkillUpBackend.signOut();
    localStorage.removeItem('skillup_session');
    sessionStorage.removeItem('skillup_session');
    clearLearnerConversation();
    closeFeature();
    renderSession();
    updateDashboard();
    showToast('You have been logged out.');
  } catch (error) {
    showToast(error.message || 'Logout failed. Please try again.');
  }
});
$('.menu-button').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
$$('.nav a').forEach((link) =>
  link.addEventListener('click', (event) => {
    event.preventDefault();
    $$('.nav a').forEach((item) => item.classList.remove('active'));
    link.classList.add('active');
    const feature = link.getAttribute('href').slice(1);
    if (feature !== 'dashboard') openFeature(feature);
    if (innerWidth < 850) $('.sidebar').classList.remove('open');
  }),
);
$$('.prompts button').forEach((button) =>
  button.addEventListener('click', () => {
    $('.chat-form input').value = button.textContent.replace('→', '').trim();
    $('.chat-form input').focus();
  }),
);
$('.chat-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('.chat-form input');
  if (!input.value.trim()) return;
  openChat();
  sendTutorMessage(input.value.trim());
  input.value = '';
});
$('.explore-btn').addEventListener('click', () => openFeature('explore'));
$('.path-btn').addEventListener('click', () => openFeature('paths'));
$('.continue-btn').addEventListener('click', continueLearning);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeAuth();
});
const courseCatalog = globalThis.SkillUpCourses;
function card(icon, title, description, action) {
  return /* HTML */ `<article class="feature-card">
    <div class="big-icon">${icon}</div>
    <h3>${title}</h3>
    <p>${description}</p>
    <footer><span>★ 4.8</span><button>${action}</button></footer>
  </article>`;
}
function courseGrid() {
  return /* HTML */ `<div class="feature-toolbar">
      <input id="courseSearch" placeholder="Search courses and topics..." /><select
        id="levelFilter"
      >
        <option>All levels</option>
        <option>Beginner</option>
      </select>
    </div>
    <div class="course-catalog">
      ${Object.values(courseCatalog)
        .map(
          (course) =>
            /* HTML */ `<article
              class="catalog-card"
              data-search="${course.title} ${course.modules.map((m) => m.title).join(' ')}"
            >
              <div class="catalog-cover ${course.color}">
                <span>${course.icon} </span
                ><small>${course.modules.length} MODULES · BEGINNER</small>
              </div>
              <div class="catalog-body">
                <h3>${course.title}</h3>
                <p>${course.summary}</p>
                <div class="catalog-meta">
                  <span>◷ ${course.hours} hours</span><span>★ ${course.rating} </span>
                </div>
                <button class="open-course" data-course-id="${course.id}">
                  View course
                </button>
              </div>
            </article>`,
        )
        .join('')}
    </div>`;
}
function achievement(icon, title, desc, status) {
  return /* HTML */ `<div class="achievement">
    <span>${icon}</span>
    <div><b>${title}</b><small>${desc}</small></div>
    <em>${status}</em>
  </div>`;
}
function leader(rank, name, xp, medal) {
  return /* HTML */ `<div class="leader">
    <i>${rank}</i>
    <div><b>${name}</b><small>${xp}</small></div>
    <em>${medal}</em>
  </div>`;
}
function learnerKey(name) {
  const user = getSession();
  return `skillup_${name}_${user?.email || 'guest'}`;
}
function getCourseProgress() {
  try {
    return (
      JSON.parse(localStorage.getItem(learnerKey('course_progress_v3'))) || {
        lessons: {},
        assignments: {},
      }
    );
  } catch {
    return {
      lessons: {},
      assignments: {},
    };
  }
}
function saveCourseProgress(data) {
  localStorage.setItem(learnerKey('course_progress_v3'), JSON.stringify(data));
}
function getActivity() {
  try {
    return JSON.parse(localStorage.getItem(learnerKey('activity_v2'))) || [];
  } catch {
    return [];
  }
}
function recordActivity(type, courseId, topic) {
  const activity = getActivity();
  activity.push({
    type,
    courseId,
    topic,
    date: new Date().toISOString(),
  });
  localStorage.setItem(learnerKey('activity_v2'), JSON.stringify(activity.slice(-200)));
  if (getSession()?.id)
    SkillUpBackend.saveActivity(type, courseId, topic).catch(() =>
      showToast(
        'Activity saved locally; cloud sync failed. Please retry while connected.',
      ),
    );
  updateDashboard();
}
function courseStats(course) {
  const state = getCourseProgress(),
    lessonKeys = [],
    assignmentKeys = [];
  course.modules.forEach((m, mi) => {
    m.lessons.forEach((_, li) => lessonKeys.push(`${course.id}-${mi}-${li}`));
    assignmentKeys.push(`${course.id}-${mi}`);
  });
  const lessons = lessonKeys.filter((k) => state.lessons[k]).length,
    assignments = assignmentKeys.filter((k) => state.assignments[k]).length,
    quizRuns = getQuizHistory().filter((r) => r.course === course.id).length;
  const projectDone = state.assignments[`${course.id}-${course.modules.length - 1}`]
    ? 1
    : 0;
  const percent = Math.round(
    (lessons / lessonKeys.length) * 40 +
      (assignments / assignmentKeys.length) * 25 +
      (Math.min(quizRuns, course.modules.length) / course.modules.length) * 20 +
      projectDone * 15,
  );
  return {
    lessons,
    totalLessons: lessonKeys.length,
    assignments,
    totalAssignments: assignmentKeys.length,
    quizRuns,
    projectDone,
    percent,
  };
}
function renderCourseDetail(courseId) {
  const course = courseCatalog[courseId],
    stats = courseStats(course);
  $('#featureTitle').textContent = course.title;
  $('#featureSubtitle').textContent =
    `Beginner · ${course.hours} hours · Final project: ${course.project}`;
  $('#featureContent').innerHTML = /* HTML */ `<div class="course-progress-summary">
      <div><span>COURSE PROGRESS</span><b>${stats.percent}%</b></div>
      <div class="progress"><i style="width:${stats.percent}%"></i></div>
      <dl>
        <div>
          <dt>Lessons</dt>
          <dd>${stats.lessons}/${stats.totalLessons}</dd>
        </div>
        <div>
          <dt>Assignments</dt>
          <dd>${stats.assignments}/${stats.totalAssignments}</dd>
        </div>
        <div>
          <dt>Quizzes</dt>
          <dd>${stats.quizRuns}/${course.modules.length}</dd>
        </div>
        <div>
          <dt>Final project</dt>
          <dd>${stats.projectDone ? 'Done' : 'Pending'}</dd>
        </div>
      </dl>
    </div>
    <div class="course-modules">
      ${course.modules
        .map((m, mi) => {
          const state = getCourseProgress();
          return /* HTML */ `<section class="module-card">
            <header>
              <span>${mi + 1} </span>
              <div>
                <small>MODULE ${mi + 1} </small>
                <h2>${m.title}</h2>
              </div>
              <button
                class="start-adaptive"
                data-course="${course.id}"
                data-mode="topic"
                data-topic="${m.topic}"
              >
                Topic quiz
              </button>
            </header>
            <div class="module-lessons">
              ${m.lessons
                .map((l, li) => {
                  const key = `${course.id}-${mi}-${li}`;
                  return /* HTML */ `<button
                    class="open-lesson"
                    data-course-id="${course.id}"
                    data-module="${mi}"
                    data-lesson="${li}"
                  >
                    <span>${state.lessons[key] ? '✓' : '▶'}</span>
                    <div><b>${l[0]}</b><small>${l[1]}</small></div>
                    <em>${state.lessons[key] ? 'Completed' : 'Study'}</em>
                  </button>`;
                })
                .join('')}
            </div>
            <div
              class="module-assignment ${state.assignments[`${course.id}-${mi}`] ? 'completed' : ''}"
            >
              <span>📋</span>
              <div><b>${m.assignment[0]} </b><small>${m.assignment[1]} </small></div>
              <button
                class="submit-assignment"
                data-key="${course.id}-${mi}"
                data-course-id="${course.id}"
              >
                ${
                  state.assignments[`${course.id}-${mi}`]
                    ? '✓ Completed'
                    : 'Open assignment'
                }
              </button>
            </div>
          </section>`;
        })
        .join('')}
    </div>`;
  bindFeatureActions();
}
function renderLesson(courseId, moduleIndex, lessonIndex) {
  tutorContext = { courseId, moduleIndex, lessonIndex };
  const course = courseCatalog[courseId],
    module = course.modules[moduleIndex],
    lesson = module.lessons[lessonIndex],
    key = `${courseId}-${moduleIndex}-${lessonIndex}`,
    done = !!getCourseProgress().lessons[key];
  $('#featureTitle').textContent = lesson[0];
  $('#featureSubtitle').textContent = `${course.title} · ${module.title}`;
  $('#featureContent').innerHTML = /* HTML */ `<article class="lesson-page">
    <button class="lesson-back">← Back to course</button>
    <section>
      <span>🎯 LEARNING OBJECTIVE</span>
      <p>${lesson[1]}</p>
    </section>
    <section>
      <span>🧠 CONCEPT</span>
      <h2>${lesson[0]}</h2>
      <p>
        ${lesson[1]} Work through the example, identify each important part, and then
        apply the same idea independently.
      </p>
    </section>
    <section>
      <span>💻 EXAMPLE</span>
      <pre><code>${escapeHtml(lesson[2])}</code></pre>
      <p class="code-note">
        Study the example line by line. Change one value and predict the result before
        running it.
      </p>
    </section>
    <section>
      <span>▶ TRY IT YOURSELF</span>
      <h3>Practice challenge</h3>
      <p>
        Create a small example of your own that demonstrates ${module.topic}. Explain what
        the key lines do and test one edge case.
      </p>
      <button class="ai-lesson-help">✦ Ask AI for a hint</button>
    </section>
    <section>
      <span>🧩 QUICK CHECK</span>
      <p>In one sentence, explain when you would use this concept in a real project.</p>
      <textarea placeholder="Write your answer..."></textarea>
    </section>
    <button
      class="mark-lesson gradient-btn"
      data-key="${key}"
      data-course-id="${courseId}"
    >
      ${done ? '✓ Lesson completed' : 'Mark lesson as complete · +20 XP'}
    </button>
  </article>`;
  bindFeatureActions();
  $('.lesson-back').addEventListener('click', () => renderCourseDetail(courseId));
  $('.ai-lesson-help').addEventListener('click', openChat);
}
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
function completeLesson(key, courseId) {
  const state = getCourseProgress();
  if (!state.lessons[key]) recordActivity('lesson', courseId, key);
  state.lessons[key] = true;
  saveCourseProgress(state);
  if (getSession()?.id)
    SkillUpBackend.saveLesson(key, courseId).catch(() =>
      showToast('Lesson saved locally; cloud sync failed. Please retry while connected.'),
    );
  showToast('Lesson completed · +20 XP');
  renderCourseDetail(courseId);
  updateDashboard();
}
function submitAssignment(key, courseId) {
  const course = courseCatalog[courseId],
    mi = Number(key.split('-').pop()),
    assignment = course.modules[mi].assignment;
  $('#featureContent').innerHTML = /* HTML */ `<div class="assignment-page">
    <button class="assignment-back">← Back to course</button><span>📋 ASSIGNMENT</span>
    <h2>${assignment[0]}</h2>
    <p>${assignment[1]}</p>
    <div class="requirements">
      <h3>Submission requirements</h3>
      <label>✓ Complete every requested component</label
      ><label>✓ Test your work before submitting</label
      ><label>✓ Include a short explanation of your approach</label>
    </div>
    <label class="submission-label"
      >GitHub / project URL<input
        id="submissionUrl"
        type="url"
        placeholder="https://github.com/your-project"
    /></label>
    <div class="submission-or">or</div>
    <label class="submission-label"
      >Paste code or written response<textarea
        id="submissionText"
        placeholder="Add your work here..."
      ></textarea></label
    ><button class="finish-assignment gradient-btn">Submit assignment · +50 XP</button>
  </div>`;
  $('.assignment-back').addEventListener('click', () => renderCourseDetail(courseId));
  $('.finish-assignment').addEventListener('click', () => {
    const url = $('#submissionUrl').value.trim(),
      answer = $('#submissionText').value.trim();
    if (!url && !answer) {
      showToast('Add a project link or written response first.');
      return;
    }
    const state = getCourseProgress();
    if (!state.assignments[key])
      recordActivity('assignment', courseId, course.modules[mi].topic);
    state.assignments[key] = true;
    saveCourseProgress(state);
    if (getSession()?.id)
      SkillUpBackend.saveAssignment(key, courseId, answer, url).catch(() =>
        showToast(
          'Submission saved locally; cloud sync failed. Please retry while connected.',
        ),
      );
    showToast('Assignment completed · +50 XP');
    renderCourseDetail(courseId);
    updateDashboard();
  });
}
const featureData = {
  explore: {
    title: 'Explore Courses',
    subtitle: 'Discover courses matched to your goals and experience.',
    content: courseGrid(),
  },
  paths: {
    title: 'Learning Paths',
    subtitle: 'Follow structured roadmaps designed for real-world outcomes.',
    content: /* HTML */ `<div class="feature-grid">
      ${card('🐍', 'Python Developer', '5 courses · 32 hours', 'Continue path')}${card('🌐', 'Full-Stack Web Developer', '8 courses · 54 hours', 'Start path')}${card('🧠', 'AI & Machine Learning', '7 courses · 46 hours', 'View path')}
    </div>`,
  },
  learning: {
    title: 'My Learning',
    subtitle: 'Pick up exactly where you left off.',
    content: /* HTML */ `<div class="feature-grid">
      ${card('🐍', 'Python Fundamentals', '68% complete', 'Continue')}${card('⌨️', 'Web Development', '32% complete', 'Continue')}${card('🗃️', 'SQL Basics', '12% complete', 'Continue')}
    </div>`,
  },
  quizzes: {
    title: 'Adaptive Quizzes',
    subtitle:
      'Your quiz changes as you learn and targets the topics that need more practice.',
    content: '',
  },
  progress: {
    title: 'Your Progress',
    subtitle: 'Track momentum, scores, and learning consistency.',
    content: /* HTML */ `<div class="metric-row">
        <div class="metric"><span>Overall progress</span><b>75%</b></div>
        <div class="metric"><span>Learning hours</span><b>48.5h</b></div>
        <div class="metric"><span>Courses complete</span><b>4</b></div>
        <div class="metric"><span>Current streak</span><b>7 days</b></div>
      </div>
      <div class="feature-card" style="margin-top:16px">
        <h3>Weekly learning goal</h3>
        <p>You have completed 6 of your 8 planned hours this week.</p>
        <div class="progress"><i style="width:75%"></i></div>
      </div>`,
  },
  achievements: {
    title: 'Achievements',
    subtitle: 'Celebrate every milestone in your learning journey.',
    content: /* HTML */ `<div class="achievement-list">
      ${achievement('🔥', 'Week Warrior', 'Maintain a 7-day learning streak', 'Unlocked')}${achievement('🐍', 'Python Explorer', 'Complete Python Fundamentals', '68%')}${achievement('⚡', 'Quick Thinker', 'Score 90% or higher on 5 quizzes', '3 / 5')}${achievement('🏆', 'Course Champion', 'Complete your first learning path', 'Locked')}
    </div>`,
  },
  leaderboard: {
    title: 'Leaderboard',
    subtitle: 'See how your learning activity compares this week.',
    content: /* HTML */ `<div class="leader-list">
      ${leader('1', 'Maya Chen', '2,840 XP', '🥇')}${leader('2', 'Rohan Patel', '2,590 XP', '🥈')}${leader('3', 'Arjun Sharma', '2,310 XP', '🥉')}${leader('4', 'Sara Khan', '2,120 XP', '')}${leader('5', 'Noah Williams', '1,980 XP', '')}
    </div>`,
  },
  settings: {
    title: 'Settings',
    subtitle: 'Personalize your SkillUp learning experience.',
    content: /* HTML */ `<div class="settings-list">
      <div class="setting">
        <div>
          <b>Email notifications</b
          ><small>Receive course reminders and progress updates</small>
        </div>
        <button class="toggle on" aria-label="Toggle email notifications"></button>
      </div>
      <div class="setting">
        <div>
          <b>Daily learning reminder</b><small>Remind me every day at 7:00 PM</small>
        </div>
        <button class="toggle on" aria-label="Toggle daily reminder"></button>
      </div>
      <div class="setting">
        <div>
          <b>Sound effects</b><small>Play sounds for achievements and quiz results</small>
        </div>
        <button class="toggle" aria-label="Toggle sound effects"></button>
      </div>
      <div class="setting">
        <div>
          <b>Profile privacy</b><small>Show my progress on the leaderboard</small>
        </div>
        <button class="toggle on" aria-label="Toggle profile privacy"></button>
      </div>
      <div class="setting">
        <div>
          <b>Reset learning progress</b><small>This action requires confirmation</small>
        </div>
        <button class="danger-action">Reset</button>
      </div>
    </div>`,
  },
};
function openFeature(name) {
  invalidateQuiz();
  tutorContext = null;
  if (name === 'mentor') {
    openChat();
    return;
  }
  const data = featureData[name];
  if (!data) return;
  const dynamic = {
    quizzes: renderQuizHome,
    learning: renderMyLearning,
    progress: renderProgressView,
    achievements: renderAchievements,
    leaderboard: renderLeaderboard,
  };
  $('#featureTitle').textContent = data.title;
  $('#featureSubtitle').textContent = data.subtitle;
  $('#featureContent').innerHTML = dynamic[name] ? dynamic[name]() : data.content;
  $('#featureOverlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  bindFeatureActions();
}
function closeFeature() {
  invalidateQuiz();
  tutorContext = null;
  $('#featureOverlay').classList.add('hidden');
  document.body.style.overflow = '';
  $$('.nav a').forEach((a) =>
    a.classList.toggle('active', a.getAttribute('href') === '#dashboard'),
  );
}
$$('[data-feature-close]').forEach((el) => el.addEventListener('click', closeFeature));
function bindFeatureActions() {
  $$('.feature-card button').forEach((b) =>
    b.addEventListener('click', () => showToast(`${b.textContent} is ready to begin.`)),
  );
  $$('.toggle').forEach((b) =>
    b.addEventListener('click', () => {
      b.classList.toggle('on');
      showToast('Setting saved.');
    }),
  );
  $$('.start-adaptive').forEach((b) =>
    b.addEventListener('click', () =>
      startAdaptiveQuiz(b.dataset.course, b.dataset.mode || 'normal', b.dataset.topic),
    ),
  );
  $$('.open-course').forEach((b) =>
    b.addEventListener('click', () => renderCourseDetail(b.dataset.courseId)),
  );
  $$('.open-lesson').forEach((b) =>
    b.addEventListener('click', () =>
      renderLesson(
        b.dataset.courseId,
        Number(b.dataset.module),
        Number(b.dataset.lesson),
      ),
    ),
  );
  $$('.mark-lesson').forEach((b) =>
    b.addEventListener('click', () => completeLesson(b.dataset.key, b.dataset.courseId)),
  );
  $$('.submit-assignment').forEach((b) =>
    b.addEventListener('click', () =>
      submitAssignment(b.dataset.key, b.dataset.courseId),
    ),
  );
  const courseSearch = $('#courseSearch');
  if (courseSearch)
    courseSearch.addEventListener('input', () =>
      $$('.catalog-card').forEach((c) =>
        c.classList.toggle(
          'hidden',
          !c.dataset.search.toLowerCase().includes(courseSearch.value.toLowerCase()),
        ),
      ),
    );
  $$('.quiz-options button').forEach((b) =>
    b.addEventListener('click', () => submitAdaptiveAnswer(Number(b.dataset.index))),
  );
  const next = $('#nextQuestion');
  if (next) next.addEventListener('click', nextAdaptiveQuestion);
  const reset = $('.danger-action');
  if (reset)
    reset.addEventListener('click', () =>
      showToast('Progress reset was cancelled for safety.'),
    );
}
function openChat() {
  $('#floatingChat').classList.remove('hidden');
  $('#chatFab').classList.add('hidden');
  setTimeout(() => $('#floatingChatInput').focus(), 60);
}
function closeChat() {
  $('#floatingChat').classList.add('hidden');
  if (innerWidth <= 1200) $('#chatFab').classList.remove('hidden');
}
$('#chatFab').addEventListener('click', openChat);
$('#closeChat').addEventListener('click', closeChat);
$$('.ask-ai').forEach((b) => b.addEventListener('click', openChat));
$$('.quick-chips button').forEach((b) =>
  b.addEventListener('click', () => {
    $('#floatingChatInput').value = b.textContent;
    $('#floatingChatInput').focus();
  }),
);
$('#floatingChatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#floatingChatInput');
  const message = input.value.trim();
  if (!message) return;
  sendTutorMessage(message);
  input.value = '';
});
window.addEventListener('resize', () => {
  if (innerWidth > 1200) {
    $('#chatFab').classList.add('hidden');
    $('#floatingChat').classList.add('hidden');
  } else if ($('#floatingChat').classList.contains('hidden'))
    $('#chatFab').classList.remove('hidden');
});
const quizBank = {
  python: [
    {
      topic: 'Functions',
      level: 1,
      q: 'Which keyword defines a function in Python?',
      options: ['func', 'def', 'function', 'lambda'],
      answer: 1,
      explain: 'Python uses the def keyword to declare a named function.',
    },
    {
      topic: 'Data Types',
      level: 1,
      q: 'Which value is a Python list?',
      options: ['(1, 2)', '{1, 2}', '[1, 2]', '<1, 2>'],
      answer: 2,
      explain: 'Square brackets create a list, which is ordered and mutable.',
    },
    {
      topic: 'Loops',
      level: 1,
      q: 'Which loop is commonly used to iterate over a sequence?',
      options: ['for', 'switch', 'repeat', 'each'],
      answer: 0,
      explain: 'A for loop iterates directly over items in a sequence.',
    },
    {
      topic: 'Functions',
      level: 2,
      q: 'What does *args collect in a function?',
      options: [
        'Keyword arguments',
        'Extra positional arguments',
        'Return values',
        'Exceptions',
      ],
      answer: 1,
      explain: '*args collects additional positional arguments into a tuple.',
    },
    {
      topic: 'Data Types',
      level: 2,
      q: 'Which collection stores unique values?',
      options: ['list', 'tuple', 'set', 'string'],
      answer: 2,
      explain: 'A set automatically keeps only unique elements.',
    },
    {
      topic: 'Loops',
      level: 2,
      q: 'What does continue do inside a loop?',
      options: [
        'Ends the loop',
        'Skips to the next iteration',
        'Restarts the program',
        'Returns a value',
      ],
      answer: 1,
      explain: 'continue skips the remainder of the current iteration.',
    },
    {
      topic: 'OOP',
      level: 2,
      q: 'What is the first parameter of an instance method usually called?',
      options: ['this', 'self', 'instance', 'object'],
      answer: 1,
      explain: 'By convention, Python instance methods receive self first.',
    },
    {
      topic: 'OOP',
      level: 3,
      q: 'Which method initializes a newly created object?',
      options: ['__start__', '__new_object__', '__init__', '__create__'],
      answer: 2,
      explain: '__init__ initializes an instance after it is created.',
    },
    {
      topic: 'Functions',
      level: 3,
      q: 'What is a closure?',
      options: [
        'A function with no return',
        'A function retaining its enclosing scope',
        'A closed file',
        'A class method',
      ],
      answer: 1,
      explain: 'A closure remembers variables from the enclosing lexical scope.',
    },
  ],
  sql: [
    {
      topic: 'Queries',
      level: 1,
      q: 'Which clause filters rows?',
      options: ['ORDER BY', 'WHERE', 'GROUP BY', 'JOIN'],
      answer: 1,
      explain: 'WHERE filters rows before grouping or ordering.',
    },
    {
      topic: 'Joins',
      level: 1,
      q: 'Which join returns matching rows from both tables?',
      options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'FULL JOIN'],
      answer: 0,
      explain: 'INNER JOIN returns rows with matching keys on both sides.',
    },
    {
      topic: 'Aggregation',
      level: 2,
      q: 'Which function counts rows?',
      options: ['SUM', 'TOTAL', 'COUNT', 'SIZE'],
      answer: 2,
      explain: 'COUNT returns the number of matching rows.',
    },
    {
      topic: 'Queries',
      level: 2,
      q: 'Which clause sorts a result set?',
      options: ['SORT', 'ORDER BY', 'ARRANGE', 'GROUP BY'],
      answer: 1,
      explain: 'ORDER BY sorts query results by one or more columns.',
    },
    {
      topic: 'Joins',
      level: 3,
      q: 'A LEFT JOIN keeps which unmatched rows?',
      options: ['Right table only', 'Left table only', 'Neither table', 'Both tables'],
      answer: 1,
      explain: 'LEFT JOIN retains every row from the left table.',
    },
  ],
  web: [
    {
      topic: 'HTML',
      level: 1,
      q: 'Which element represents the main page heading?',
      options: ['<head>', '<h1>', '<title>', '<header>'],
      answer: 1,
      explain: 'The h1 element represents the top-level content heading.',
    },
    {
      topic: 'CSS',
      level: 1,
      q: 'Which property changes text color?',
      options: ['font-color', 'text-color', 'color', 'foreground'],
      answer: 2,
      explain: 'The CSS color property sets the foreground text color.',
    },
    {
      topic: 'JavaScript',
      level: 2,
      q: 'Which keyword declares a block-scoped variable?',
      options: ['var', 'let', 'define', 'dim'],
      answer: 1,
      explain: 'let creates a block-scoped variable.',
    },
    {
      topic: 'CSS',
      level: 2,
      q: 'Which layout system is one-dimensional?',
      options: ['Grid', 'Flexbox', 'Table', 'Float'],
      answer: 1,
      explain: 'Flexbox primarily lays items out along one axis.',
    },
    {
      topic: 'JavaScript',
      level: 3,
      q: 'What does await operate on?',
      options: ['A CSS rule', 'A Promise', 'An HTML node', 'A loop only'],
      answer: 1,
      explain: 'await pauses an async function until a Promise settles.',
    },
    {
      topic: 'Web Basics',
      level: 1,
      q: 'What sends an HTTP response?',
      options: ['Browser only', 'Web server', 'CSS file', 'Keyboard'],
      answer: 1,
      explain: 'A web server processes the request and returns an HTTP response.',
    },
    {
      topic: 'Web Integration',
      level: 2,
      q: 'What should happen before a form is submitted?',
      options: ['Delete inputs', 'Validate inputs', 'Reload twice', 'Remove labels'],
      answer: 1,
      explain: 'Validation catches missing or invalid values before submission.',
    },
  ],
  ml: [
    {
      topic: 'AI Basics',
      level: 1,
      q: 'How are AI and ML related?',
      options: [
        'They are unrelated',
        'ML is one approach within AI',
        'AI is only robots',
        'ML never uses data',
      ],
      answer: 1,
      explain: 'Machine learning is a major approach used to build AI systems.',
    },
    {
      topic: 'ML Basics',
      level: 1,
      q: 'What is a feature?',
      options: [
        'The value being predicted only',
        'An input variable used by a model',
        'A model error',
        'A test score',
      ],
      answer: 1,
      explain: 'Features are input variables used to make a prediction.',
    },
    {
      topic: 'ML Types',
      level: 1,
      q: 'Which learning type uses labeled examples?',
      options: ['Supervised', 'Unsupervised', 'Reinforcement only', 'Random'],
      answer: 0,
      explain: 'Supervised learning learns from examples paired with labels.',
    },
    {
      topic: 'Algorithms',
      level: 2,
      q: 'Which algorithm predicts a continuous number?',
      options: ['Linear regression', 'K-means only', 'Apriori', 'PCA only'],
      answer: 0,
      explain: 'Linear regression predicts continuous numeric values.',
    },
    {
      topic: 'Model Building',
      level: 2,
      q: 'Why use a test set?',
      options: [
        'To train twice',
        'To evaluate unseen-data performance',
        'To remove all features',
        'To guarantee perfection',
      ],
      answer: 1,
      explain: 'A held-out test set estimates how the model generalizes.',
    },
    {
      topic: 'Prediction Project',
      level: 2,
      q: 'Which is a suitable feature for predicting student score?',
      options: [
        'Study hours',
        'Predicted score itself',
        'Random ID only',
        'The answer key',
      ],
      answer: 0,
      explain: 'Study hours can contain useful predictive information.',
    },
  ],
};
const targetedPracticeBank = {
  Functions: [
    {
      topic: 'Functions',
      level: 1,
      q: 'What does return do?',
      options: [
        'Repeats a loop',
        'Sends a value back to the caller',
        'Prints automatically',
        'Deletes a function',
      ],
      answer: 1,
      explain: 'return ends the function call and sends a result back.',
    },
    {
      topic: 'Functions',
      level: 2,
      q: 'Which call passes 5 to parameter x?',
      options: ['f[x]', 'f(5)', 'f{x:5}', 'call f 5'],
      answer: 1,
      explain: 'Python calls a function using parentheses.',
    },
    {
      topic: 'Functions',
      level: 2,
      q: 'A variable created inside a function is usually what scope?',
      options: ['Global', 'Local', 'Network', 'Class-only'],
      answer: 1,
      explain: 'A function body creates local scope for its variables.',
    },
    {
      topic: 'Functions',
      level: 3,
      q: 'What does **kwargs collect?',
      options: ['Extra keyword arguments', 'Only integers', 'Return values', 'Imports'],
      answer: 0,
      explain: '**kwargs collects extra named arguments in a dictionary.',
    },
  ],
  'Data Types': [
    {
      topic: 'Data Types',
      level: 1,
      q: 'Which type stores True or False?',
      options: ['str', 'bool', 'float', 'list'],
      answer: 1,
      explain: 'bool represents the Boolean values True and False.',
    },
    {
      topic: 'Data Types',
      level: 2,
      q: 'Which collection is immutable?',
      options: ['list', 'set', 'dict', 'tuple'],
      answer: 3,
      explain: 'Tuples cannot be changed after creation.',
    },
    {
      topic: 'Data Types',
      level: 2,
      q: 'What does a dictionary store?',
      options: ['Key-value pairs', 'Only unique numbers', 'Characters only', 'Rows only'],
      answer: 0,
      explain: 'Dictionaries map unique keys to values.',
    },
  ],
  Loops: [
    {
      topic: 'Loops',
      level: 1,
      q: 'What does range(3) produce?',
      options: ['1,2,3', '0,1,2', '0,1,2,3', '3 only'],
      answer: 1,
      explain: 'range(3) starts at zero and stops before three.',
    },
    {
      topic: 'Loops',
      level: 2,
      q: 'What does break do?',
      options: [
        'Skips one item',
        'Ends the nearest loop',
        'Restarts the loop',
        'Creates a function',
      ],
      answer: 1,
      explain: 'break exits the nearest enclosing loop.',
    },
    {
      topic: 'Loops',
      level: 3,
      q: 'Which loop may execute zero times?',
      options: [
        'A while loop with a false initial condition',
        'Every for loop',
        'No loop',
        'Only nested loops',
      ],
      answer: 0,
      explain: 'A while loop checks its condition before the first iteration.',
    },
  ],
  OOP: [
    {
      topic: 'OOP',
      level: 1,
      q: 'What is an object?',
      options: ['An instance of a class', 'A loop', 'A module import', 'A comment'],
      answer: 0,
      explain: 'An object is a concrete instance created from a class.',
    },
    {
      topic: 'OOP',
      level: 2,
      q: 'Inheritance primarily supports what?',
      options: [
        'Code reuse and specialization',
        'Deleting classes',
        'Only printing',
        'Database joins',
      ],
      answer: 0,
      explain: 'Inheritance lets a subclass reuse and extend a parent class.',
    },
  ],
  Queries: [
    {
      topic: 'Queries',
      level: 1,
      q: 'Which statement reads table data?',
      options: ['SELECT', 'INSERT', 'DROP', 'CREATE'],
      answer: 0,
      explain: 'SELECT retrieves rows and columns.',
    },
    {
      topic: 'Queries',
      level: 2,
      q: 'Which operator supports wildcard matching?',
      options: ['IN', 'LIKE', 'BETWEEN only', 'AS'],
      answer: 1,
      explain: 'LIKE matches text patterns using wildcards.',
    },
    {
      topic: 'Queries',
      level: 3,
      q: 'Which clause filters grouped results?',
      options: ['WHERE only', 'HAVING', 'ORDER', 'VALUES'],
      answer: 1,
      explain: 'HAVING filters groups after aggregation.',
    },
  ],
  Joins: [
    {
      topic: 'Joins',
      level: 1,
      q: 'What connects rows in a join?',
      options: ['A join condition', 'A font', 'A loop', 'A comment'],
      answer: 0,
      explain: 'The ON condition defines how table rows correspond.',
    },
    {
      topic: 'Joins',
      level: 2,
      q: 'Which join returns all left and right rows?',
      options: ['INNER', 'LEFT', 'FULL OUTER', 'CROSS only'],
      answer: 2,
      explain: 'FULL OUTER JOIN retains matches and unmatched rows from both tables.',
    },
  ],
  HTML: [
    {
      topic: 'HTML',
      level: 1,
      q: 'Which attribute describes an image?',
      options: ['src', 'alt', 'href', 'style only'],
      answer: 1,
      explain: 'alt provides a text alternative for an image.',
    },
    {
      topic: 'HTML',
      level: 2,
      q: 'Which element labels primary navigation?',
      options: ['<nav>', '<div>', '<span>', '<b>'],
      answer: 0,
      explain: 'nav semantically identifies a navigation region.',
    },
  ],
  CSS: [
    {
      topic: 'CSS',
      level: 1,
      q: 'Which property adds inner spacing?',
      options: ['margin', 'padding', 'gap only', 'outline'],
      answer: 1,
      explain: 'Padding is space inside the border.',
    },
    {
      topic: 'CSS',
      level: 2,
      q: 'Which unit is relative to root font size?',
      options: ['px', 'rem', 'vh', 'cm'],
      answer: 1,
      explain: 'rem is based on the root element font size.',
    },
    {
      topic: 'CSS',
      level: 3,
      q: 'Which Grid function makes responsive repeated columns?',
      options: ['repeat()', 'rotate()', 'translate()', 'calc-only()'],
      answer: 0,
      explain: 'repeat() concisely defines repeated grid tracks.',
    },
  ],
  JavaScript: [
    {
      topic: 'JavaScript',
      level: 1,
      q: 'Which operator checks strict equality?',
      options: ['=', '==', '===', '=>'],
      answer: 2,
      explain: '=== compares value and type without coercion.',
    },
    {
      topic: 'JavaScript',
      level: 2,
      q: 'Which method attaches an event handler?',
      options: ['addEventListener', 'appendText', 'queryValue', 'listenOnly'],
      answer: 0,
      explain: 'addEventListener registers a handler for an event type.',
    },
    {
      topic: 'JavaScript',
      level: 3,
      q: 'What does Array.map return?',
      options: [
        'A new transformed array',
        'Always a number',
        'Nothing',
        'The original array only',
      ],
      answer: 0,
      explain: 'map creates a new array from returned values.',
    },
  ],
  'AI Basics': [
    {
      topic: 'AI Basics',
      level: 1,
      q: 'Which is an AI limitation?',
      options: [
        'Models can reflect biased data',
        'AI is always correct',
        'AI needs no evaluation',
        'AI understands everything',
      ],
      answer: 0,
      explain: 'Training data and design choices can create biased outcomes.',
    },
  ],
  'ML Basics': [
    {
      topic: 'ML Basics',
      level: 1,
      q: 'What is a label?',
      options: [
        'A model input only',
        'The target value to predict',
        'A chart color',
        'A database key only',
      ],
      answer: 1,
      explain: 'In supervised learning, the label is the target output.',
    },
    {
      topic: 'ML Basics',
      level: 2,
      q: 'What is overfitting?',
      options: [
        'Poor training and testing performance',
        'Learning training details that do not generalize',
        'Using too little code',
        'Deleting features',
      ],
      answer: 1,
      explain:
        'An overfit model performs well on training data but poorly on unseen data.',
    },
  ],
  Algorithms: [
    {
      topic: 'Algorithms',
      level: 2,
      q: 'Which algorithm groups unlabeled examples?',
      options: [
        'K-means',
        'Linear regression only',
        'Logistic regression',
        'Naive printing',
      ],
      answer: 0,
      explain: 'K-means is an unsupervised clustering algorithm.',
    },
    {
      topic: 'Algorithms',
      level: 3,
      q: 'What does KNN use for prediction?',
      options: [
        'Nearby labeled examples',
        'Only a formula slope',
        'A SQL join',
        'Random output',
      ],
      answer: 0,
      explain: 'KNN predicts from the labels or values of nearby examples.',
    },
  ],
};
function allStats() {
  const courses = Object.values(courseCatalog).map((course) => ({
    course,
    ...courseStats(course),
  }));
  const lessons = courses.reduce((n, c) => n + c.lessons, 0),
    assignments = courses.reduce((n, c) => n + c.assignments, 0),
    quizzes = getQuizHistory().length,
    totalLessons = courses.reduce((n, c) => n + c.totalLessons, 0);
  const xp = lessons * 20 + assignments * 50 + quizzes * 30;
  const overall = totalLessons
    ? Math.round(courses.reduce((n, c) => n + c.percent, 0) / courses.length)
    : 0;
  return {
    courses,
    lessons,
    assignments,
    quizzes,
    xp,
    overall,
  };
}
function updateDashboard() {
  const stats = allStats(),
    user = getSession(),
    active = stats.courses.filter((c) => c.percent > 0),
    completed = stats.courses.filter((c) => c.percent === 100),
    activity = getActivity();
  const streakDays = new Set(activity.map((a) => a.date.slice(0, 10))).size;
  $('.streak b').innerHTML = /* HTML */ `${streakDays}<small>Day Streak</small>`;
  const continueCard = $('.continue-card');
  const nextCourse = active.sort((a, b) => b.percent - a.percent)[0] || stats.courses[0];
  continueCard.querySelector('h3').textContent = active.length
    ? nextCourse.course.title
    : 'Start your first course';
  continueCard.querySelector('.progress i').style.width = `${nextCourse.percent}%`;
  continueCard.querySelector('.continue-info small').textContent =
    `${nextCourse.percent}% Complete`;
  continueCard.dataset.courseId = nextCourse.course.id;
  $('.donut b').textContent = `${stats.overall}%`;
  const donut = $('.donut');
  donut.style.background = `conic-gradient(#a543f2 0 ${Math.min(stats.overall, 28)}%,#1baeff ${Math.min(stats.overall, 28)}% ${stats.overall}%,#1a2750 ${stats.overall}%)`;
  const values = [
    stats.courses.filter((c) => c.percent > 0).length,
    completed.length,
    stats.quizzes,
    stats.quizzes ? quizAnalytics().accuracy + '%' : '—',
  ];
  $$('.stats dl dd').forEach((dd, i) => (dd.textContent = values[i]));
  const now = new Date();
  $$('.chart-bars>div').forEach((bar, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    const count = activity.filter(
      (a) => a.date.slice(0, 10) === d.toISOString().slice(0, 10),
    ).length;
    bar.style.setProperty('--h', `${Math.min(100, count * 25)}%`);
  });
  $$('.courses article p').forEach((p) => p.classList.add('hidden'));
  const recTitles = $$('.recommendations article h3');
  const weak = quizAnalytics().weak;
  recTitles.forEach((title, i) => {
    if (weak[i]) title.textContent = `Review ${weak[i].topic}`;
  });
  if (!user) {
    $('#profileName').textContent = 'Learner';
  }
}
function continueLearning() {
  const courseId = $('.continue-card').dataset.courseId || 'web',
    course = courseCatalog[courseId],
    state = getCourseProgress();
  for (let mi = 0; mi < course.modules.length; mi++) {
    for (let li = 0; li < course.modules[mi].lessons.length; li++) {
      if (!state.lessons[`${courseId}-${mi}-${li}`]) {
        openFeature('explore');
        renderLesson(courseId, mi, li);
        return;
      }
    }
  }
  openFeature('explore');
  renderCourseDetail(courseId);
}
function renderMyLearning() {
  const stats = allStats();
  return /* HTML */ `<div class="feature-grid">
    ${stats.courses
      .map(
        (c) =>
          /* HTML */ `<article class="feature-card">
            <div class="big-icon">${c.course.icon}</div>
            <h3>${c.course.title}</h3>
            <p>
              ${c.lessons} /${c.totalLessons} lessons · ${c.assignments}
              /${c.totalAssignments} assignments
            </p>
            <div class="progress"><i style="width:${c.percent}%"></i></div>
            <footer>
              <span>${c.percent} % complete</span
              ><button class="open-course" data-course-id="${c.course.id}">
                ${c.percent ? 'Continue' : 'Start'}
              </button>
            </footer>
          </article>`,
      )
      .join('')}
  </div>`;
}
function renderProgressView() {
  const s = allStats();
  return /* HTML */ `<div class="metric-row">
      <div class="metric"><span>Overall progress</span><b>${s.overall}%</b></div>
      <div class="metric"><span>Lessons complete</span><b>${s.lessons}</b></div>
      <div class="metric"><span>Assignments</span><b>${s.assignments}</b></div>
      <div class="metric"><span>XP earned</span><b>${s.xp}</b></div>
    </div>
    <div class="course-progress-list">
      ${s.courses
        .map(
          (c) =>
            /* HTML */ `<div class="topic-row">
              <b>${c.course.title} </b>
              <div class="progress"><i style="width:${c.percent}%"></i></div>
              <span>${c.percent} %</span>
            </div>`,
        )
        .join('')}
    </div>`;
}
function renderAchievements() {
  const s = allStats(),
    items = [
      ['🔥', 'First Step', 'Complete your first lesson', s.lessons >= 1],
      ['📚', 'Focused Learner', 'Complete 10 lessons', s.lessons >= 10],
      ['⚡', 'Quiz Starter', 'Finish your first adaptive quiz', s.quizzes >= 1],
      ['🏅', 'Assignment Builder', 'Submit 3 assignments', s.assignments >= 3],
      [
        '🏆',
        'Course Champion',
        'Complete one full course',
        s.courses.some((c) => c.percent === 100),
      ],
    ];
  return /* HTML */ `<div class="achievement-list">
    ${items.map(([icon, title, desc, done]) => achievement(icon, title, desc, done ? 'Unlocked' : 'Locked')).join('')}
  </div>`;
}
function renderLeaderboard() {
  const user = getSession(),
    s = allStats();
  return user
    ? /* HTML */ `<div class="leaderboard-note">
          Only genuine learner activity is shown. Other users appear after a shared
          backend is connected.
        </div>
        <div class="leader-list">
          ${leader(
            '1',
            user.name,
            `${s.xp}
  XP`,
            s.xp ? '⭐' : '',
          )}
        </div>`
    : /* HTML */ `<div class="empty-state">
        <span>🔐</span>
        <h2>Log in to join the leaderboard</h2>
        <p>Your earned XP will appear here.</p>
      </div>`;
}
function tutorReply(message) {
  const q = message.toLowerCase(),
    stats = allStats(),
    weak = quizAnalytics().weak[0];
  if (/progress|score|doing/.test(q))
    return `You have completed ${stats.lessons} lessons and ${stats.assignments} assignments, earned ${stats.xp} XP, and your overall course progress is ${stats.overall}%.${
      weak
        ? ` Your current weakest quiz topic is ${weak.topic}
  at ${weak.accuracy}
  %.`
        : ''
    }`;
  if (/weak|improve|practice|recommend/.test(q))
    return weak
      ? `I recommend an 8-question targeted practice session on ${weak.topic}. Your current accuracy is ${weak.accuracy}%. Open Adaptive Quizzes → Weak topics → Practice now.`
      : 'I do not have enough quiz evidence yet. Complete one course quiz and I’ll identify the exact topics to target.';
  if (/python/.test(q))
    return 'Start with variables and data types, then conditions, loops, functions, and data structures. For practice, build a grade calculator and explain each decision branch.';
  if (/sql|database/.test(q))
    return 'Practice SQL in this order: SELECT and WHERE, sorting and aggregation, then keys and JOINs. Use the Student Database assignment to apply each query to real tables.';
  if (/javascript|web|html|css/.test(q))
    return 'For Web Development, study HTML structure first, CSS layout second, and JavaScript behavior third. The portfolio project combines all three and exposes gaps quickly.';
  if (/ai|machine learning|ml/.test(q))
    return 'Begin with datasets, features, and labels. Then compare supervised, unsupervised, and reinforcement learning before training the Student Score Predictor.';
  if (/hint|confused|explain/.test(q)) {
    const current = $('#featureTitle')?.textContent || 'this topic';
    return `For ${current}, focus on the learning objective, trace the provided example one line at a time, then change one input and predict the result. Tell me the exact line or concept that is unclear and I’ll narrow it down.`;
  }
  return 'I can help with a lesson explanation, a coding hint, your course progress, weak quiz topics, or a recommended next step. Ask me about the exact topic you are studying.';
}
let tutorConversation = [];
let tutorBusy = false;
let tutorContext = null;

async function sendTutorMessage(message) {
  if (tutorBusy) {
    showToast('Please wait for the current reply.');
    return;
  }
  if (message.length > 4000) {
    showToast('Please keep your question under 4,000 characters.');
    return;
  }
  const messages = $('#floatingMessages');
  const owner = getSession()?.id || null;
  const userMessage = document.createElement('div');
  userMessage.className = 'user-message';
  userMessage.textContent = message;
  const reply = document.createElement('div');
  reply.className = 'assistant-message typing';
  reply.textContent = owner ? 'Thinking…' : 'Preparing local guidance…';
  messages.append(userMessage, reply);
  messages.scrollTop = messages.scrollHeight;
  tutorBusy = true;
  try {
    const answer = owner
      ? await SkillUpBackend.askTutor({
          question: message,
          currentPage: $('#featureTitle')?.textContent || 'Dashboard',
          history: tutorConversation,
          ...tutorContext,
        })
      : 'Built-in guidance (not AI): ' + tutorReply(message);
    if (owner !== (getSession()?.id || null)) return;
    reply.textContent = answer;
    if (owner) {
      tutorConversation.push({ role: 'user', content: message });
      tutorConversation.push({ role: 'assistant', content: answer });
      tutorConversation = tutorConversation.slice(-8);
    }
  } catch (error) {
    if (owner !== (getSession()?.id || null)) return;
    reply.textContent = error.message;
    const retry = document.createElement('button');
    retry.className = 'outline-btn';
    retry.textContent = 'Retry';
    retry.onclick = () => {
      retry.remove();
      sendTutorMessage(message);
    };
    reply.append(document.createElement('br'), retry);
  } finally {
    tutorBusy = false;
    reply.classList.remove('typing');
    messages.scrollTop = messages.scrollHeight;
  }
}

function clearLearnerConversation() {
  tutorConversation = [];
  tutorContext = null;
  $('#floatingMessages').replaceChildren();
  invalidateQuiz();
}

$('.continue-panel .panel-head button').addEventListener('click', () =>
  openFeature('learning'),
);
$('.rec-panel .panel-head button').addEventListener('click', () =>
  openFeature('quizzes'),
);
$('.skills-panel .panel-head button').addEventListener('click', () =>
  openFeature('explore'),
);
$('.courses-panel .panel-head button').addEventListener('click', () =>
  openFeature('explore'),
);
$('.path-panel .panel-head button').addEventListener('click', () => openFeature('paths'));
$('.stats-panel .panel-head button').addEventListener('click', () =>
  openFeature('progress'),
);
$$('.skills article,.courses article,.recommendations article').forEach((card) => {
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.addEventListener('click', () =>
    openFeature(card.closest('.recommendations') ? 'quizzes' : 'explore'),
  );
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') card.click();
  });
});
$('.search input').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const query = e.target.value.trim();
  openFeature('explore');
  const field = $('#courseSearch');
  if (field) {
    field.value = query;
    field.dispatchEvent(new Event('input'));
  }
});
$('.icon-btn').addEventListener('click', () =>
  showToast('You have no new notifications.'),
);
$('.streak').addEventListener('click', () => openFeature('progress'));
$$('.steps>div').forEach((step) => {
  step.tabIndex = 0;
  step.setAttribute('role', 'button');
  step.addEventListener('click', () => openFeature('paths'));
});
async function bootstrapBackend() {
  try {
    const user = await SkillUpBackend.currentUser();
    if (user) {
      setSession(user, true);
      await SkillUpBackend.hydrate(user);
    } else {
      localStorage.removeItem('skillup_session');
      sessionStorage.removeItem('skillup_session');
    }
  } catch {
    showToast('Cloud connection unavailable; continuing locally.');
  }
  renderSession();
  updateDashboard();
}
bootstrapBackend();
