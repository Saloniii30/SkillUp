import {
  authenticate,
  consumeLimit,
  failure,
  HttpError,
  json,
  preflight,
  readBody,
} from '../_shared/http.ts';

Deno.serve(async (request: Request) => {
  const early = preflight(request);
  if (early) return early;

  try {
    const { admin, user } = await authenticate(request);
    const body = await readBody(request);

    if (
      typeof body.message !== 'string' ||
      !body.message.trim() ||
      body.message.length > 4000
    ) {
      throw new HttpError(400, 'Enter a message of up to 4,000 characters.');
    }

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      throw new HttpError(503, 'The AI tutor is not configured yet.');
    }

    await consumeLimit(admin, user.id, 'tutor', 60);

    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: body.message }] }],
        }),
      },
    );

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      console.error(
        'Gemini ask-ai request failed:',
        response.status,
        data?.error?.status,
      );
      throw new HttpError(
        502,
        'The AI tutor is temporarily unavailable. Please try again.',
      );
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map((part: any) => part?.text)
      .filter((text: unknown): text is string => typeof text === 'string')
      .join('')
      .trim();

    if (!answer) {
      throw new HttpError(502, 'The AI tutor returned no answer. Please try again.');
    }

    return json({ answer });
  } catch (error: unknown) {
    return failure(error);
  }
});
