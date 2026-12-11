const SkillUpBackend = (() => {
  const url = 'https://woayfvoqjttdagmpbxrp.supabase.co';
  const publishableKey = 'sb_publishable_KdNcpgT7nfPj63zuLNix7A_qtL_zMOT';
  const client = window.supabase?.createClient(url, publishableKey);

  function requireClient() {
    if (!client)
      throw new Error(
        'Supabase could not load. Check your internet connection and refresh.',
      );
    return client;
  }

  function userFromSession(session) {
    const user = session?.user;
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.user_metadata?.full_name || user.email.split('@')[0],
    };
  }

  async function signUp(name, email, password) {
    const { data, error } = await requireClient().auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (error) throw error;
    return {
      user: userFromSession(data.session),
      confirmationRequired: !data.session,
    };
  }

  async function signIn(email, password) {
    const { data, error } = await requireClient().auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return userFromSession(data.session);
  }

  async function signOut() {
    const { error } = await requireClient().auth.signOut();
    if (error) throw error;
  }

  async function currentUser() {
    const { data, error } = await requireClient().auth.getSession();
    if (error) throw error;
    return userFromSession(data.session);
  }

  async function requireUser() {
    const { data, error } = await requireClient().auth.getUser();
    if (error || !data.user)
      throw new Error('Please log in again to save your progress.');
    return data.user;
  }

  async function hydrate(user) {
    if (!user) return;
    const db = requireClient();
    const results = await Promise.all([
      db.from('lesson_progress').select('lesson_key, completed').eq('user_id', user.id),
      db
        .from('assignment_submissions')
        .select('assignment_key, status')
        .eq('user_id', user.id),
      db
        .from('quiz_attempts')
        .select('generated_quiz_id, course_id, completed_at, answers, score')
        .eq('user_id', user.id)
        .not('generated_quiz_id', 'is', null)
        .order('completed_at'),
      db
        .from('learning_activity')
        .select('activity_type, course_id, topic, created_at')
        .eq('user_id', user.id)
        .order('created_at'),
    ]);
    // A failed query must not erase the last successful cache.
    if (results.some((result) => result.error)) {
      throw new Error(
        'Could not load cloud progress. Apply both database migrations and try again.',
      );
    }
    if ((await currentUser())?.id !== user.id) return;
    const [lessons, assignments, quizzes, activity] = results.map(
      (result) => result.data,
    );
    const progress = { lessons: {}, assignments: {} };
    for (const row of lessons) {
      if (row.completed) progress.lessons[row.lesson_key] = true;
    }
    for (const row of assignments) {
      if (row.status === 'completed') progress.assignments[row.assignment_key] = true;
    }
    localStorage.setItem(
      `skillup_course_progress_v3_${user.email}`,
      JSON.stringify(progress),
    );
    localStorage.setItem(
      `skillup_adaptive_history_v3_${user.email}`,
      JSON.stringify(
        quizzes.map((row) => ({
          id: row.generated_quiz_id,
          course: row.course_id,
          date: row.completed_at,
          score: row.score,
          source: 'generated',
          answers: row.answers || [],
        })),
      ),
    );
    localStorage.setItem(
      `skillup_activity_v2_${user.email}`,
      JSON.stringify(
        activity.map((row) => ({
          type: row.activity_type,
          courseId: row.course_id,
          topic: row.topic,
          date: row.created_at,
        })),
      ),
    );
  }

  async function saveLesson(lessonKey, courseId) {
    const user = await requireUser();
    const { error } = await client.from('lesson_progress').upsert(
      {
        user_id: user.id,
        lesson_key: lessonKey,
        course_id: courseId,
        completed: true,
        completed_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,lesson_key' },
    );
    if (error) throw error;
  }

  async function saveAssignment(assignmentKey, courseId, answer, projectUrl) {
    const user = await requireUser();
    const { error } = await client.from('assignment_submissions').upsert(
      {
        user_id: user.id,
        assignment_key: assignmentKey,
        course_id: courseId,
        answer,
        project_url: projectUrl || null,
        status: 'completed',
        submitted_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,assignment_key' },
    );
    if (error) throw error;
  }

  async function saveActivity(type, courseId, topic) {
    const user = await requireUser();
    const { error } = await client.from('learning_activity').insert({
      user_id: user.id,
      activity_type: type,
      course_id: courseId,
      topic,
    });
    if (error) throw error;
  }

  async function invoke(name, payload, timeoutMs = 75000) {
    const db = requireClient();
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError || !sessionData.session)
      throw new Error('Please log in to use AI features.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(`${url}/functions/v1/${name}`, {
        method: 'POST',
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${sessionData.session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.error ||
            data?.message ||
            'The AI service is unavailable. Check function deployment and secrets.',
        );
      }
      if (!data) throw new Error('The backend returned an empty response.');
      return data;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error(
          'The request timed out. Please retry. Submitted quiz results will not be counted twice.',
        );
      }
      if (error instanceof TypeError) {
        throw new Error(
          'Could not reach the backend. Check your connection and function deployment.',
        );
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async function generateQuiz(payload) {
    const quiz = await invoke('generate-quiz', payload);
    if (
      !quiz.id ||
      !Array.isArray(quiz.questions) ||
      quiz.questions.length < 5 ||
      quiz.questions.some(
        (question) =>
          typeof question.q !== 'string' ||
          !Array.isArray(question.options) ||
          question.options.length !== 4,
      )
    ) {
      throw new Error('The backend returned an invalid quiz.');
    }
    return quiz;
  }

  async function submitQuiz(quizId, selections) {
    const result = await invoke('submit-quiz', { quizId, selections }, 30000);
    if (!result.id || !Array.isArray(result.answers) || !Number.isFinite(result.score)) {
      throw new Error('The backend returned an invalid result. Retry submission.');
    }
    return result;
  }

  async function askTutor(payload) {
    const data = await invoke('ai-tutor', payload);
    if (typeof data.answer !== 'string' || !data.answer.trim()) {
      throw new Error('The AI tutor returned no answer. Please try again.');
    }
    return data.answer;
  }

  return {
    client,
    signUp,
    signIn,
    signOut,
    currentUser,
    hydrate,
    saveLesson,
    saveAssignment,
    saveActivity,
    generateQuiz,
    submitQuiz,
    askTutor,
  };
})();
