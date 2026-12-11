import {
  authenticate,
  failure,
  HttpError,
  json,
  preflight,
  readBody,
} from '../_shared/http.ts';

Deno.serve(async (request) => {
  const early = preflight(request);
  if (early) return early;
  try {
    const { admin, user } = await authenticate(request);
    const { quizId, selections } = await readBody(request);
    if (
      typeof quizId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(quizId) ||
      !Array.isArray(selections) ||
      selections.length < 5 ||
      selections.length > 10 ||
      !selections.every(
        (choice) => Number.isInteger(choice) && choice >= 0 && choice <= 3,
      )
    ) {
      throw new HttpError(400, 'Choose one answer for every question.');
    }
    const { data, error } = await admin.rpc('grade_generated_quiz', {
      p_user_id: user.id,
      p_quiz_id: quizId,
      p_selections: selections,
    });
    if (error?.code === 'P0002')
      throw new HttpError(404, 'Quiz not found for this account.');
    if (error?.code === '22023')
      throw new HttpError(400, 'Check your quiz answers and retry.');
    if (error)
      throw new HttpError(
        503,
        'Could not save your results. Your answers are still on this page; retry submission.',
      );
    return json(data);
  } catch (error) {
    return failure(error);
  }
});
