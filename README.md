# SkillUp Learning Dashboard

A plain HTML, CSS, and JavaScript learning website using Supabase Auth,
PostgreSQL, and server-side Gemini calls.

## Run locally

From this folder:

```powershell
python -m http.server 4173
```

Open http://localhost:4173 and leave the terminal running. Use an HTTP server,
not a direct file:// URL, for authentication and AI features.

## Enable authentication and AI

The public Supabase URL and publishable key are already in `backend.js`.
Do not add private keys there.

### 1. Apply both database migrations

In Supabase SQL Editor, run these in order, once each:

1. `supabase/migrations/202608290001_skillup_schema.sql`
2. `supabase/migrations/202609040001_generated_quizzes.sql`

If the first migration has already been applied, run only the second.
Do not re-run the original migration after the second: it grants legacy write
permissions that the second migration intentionally removes.

Alternatively, if using CLI-managed migrations:

```powershell
npm install --save-dev supabase
npx supabase login
npx supabase link --project-ref woayfvoqjttdagmpbxrp
npx supabase db push
```

Do not mix manual SQL application and CLI migration tracking without first
reconciling which migrations are already applied.

### 2. Set private secrets

In Supabase → Edge Functions → Secrets, set:

- `GEMINI_API_KEY`: your private Google Gemini API key.

Your Gemini API account must have model access and available quota. Never paste
private keys into frontend code, this README, Git, or chat.

The hosted Supabase runtime supplies `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` to the server functions. The service-role key is
never sent to the browser.

### 3. Deploy the Edge Functions

From this project folder after CLI login/link:

```powershell
npx supabase functions deploy ai-tutor
npx supabase functions deploy ask-ai
npx supabase functions deploy generate-quiz
npx supabase functions deploy submit-quiz
```

The checked-in configuration sets `verify_jwt = false` because every handler
validates the Bearer user token through Supabase Auth before accessing data.
This supports publishable keys and asymmetric user JWTs; it does not make the
functions anonymous. Keep the authentication helper in every handler.

### 4. Configure Supabase Auth

Enable the Email provider. Add your website address to Authentication → URL
Configuration, including http://localhost:4173 and http://127.0.0.1:4173 for
local testing. If email confirmation is enabled, confirm the account before
logging in.

### 5. Test with a real account

1. Sign up, confirm the email if required, and log in.
2. Open a course and select **Topic quiz**, or open **Quizzes → Generate quiz**.
3. Answer and submit. Verify that the result says **Saved to your account**.
4. Get some answers wrong, then choose **Generate weak-topic practice**.
5. Refresh and log in again: saved results should remain.
6. Use a second account: it must not see the first learner's records.
7. Open a lesson and ask the chatbot to explain it.
8. If an operation fails, read the visible error and check the relevant
   function's logs in Supabase.

## Quiz behavior

- Course and topic quizzes generate five new questions.
- Normal course quizzes sample across the course. Weak-topic practice generates
  ten questions, with seven focused on weak topics when there is verified
  evidence.
- A topic is weak below 70% accuracy; evidence is separated by user, course,
  and topic.
- Difficulty is selected between quizzes: under 50% or no evidence starts at
  level 1, 50–79% uses level 2, and 80% or above uses level 3.
- Topic quizzes remain entirely on their requested module.
- Lessons are loaded from a shared server-owned course catalog, not arbitrary
  lesson text supplied by the browser.
- Generation rejects malformed questions and exact repeats from the last
  three quizzes. AI can still produce factual errors or semantically similar
  questions; review content before using this for high-stakes assessment.
- Answer keys stay in a server-only table. The browser sends only its choices.
  PostgreSQL grades and saves the attempt, topic evidence, and activity in
  one transaction.
- Retrying a submitted quiz returns the original result without awarding a
  second attempt.
- Explanations are returned only after the whole quiz is submitted.
- Authenticated generation is limited to 10 requests per hour per account;
  tutor requests are limited to 60. Failed generation attempts can consume a
  request. Configure provider spending limits separately.
- Guest practice uses the existing question bank and stays on that device.
  Signed-in fallback practice is explicitly labelled and does not affect
  cloud scores or AI targeting.
- Legacy client-graded attempts remain in the database but are not treated as
  verified results in the new signed-in quiz history. New verified topic
  evidence starts with the first server-graded attempt.

## Chatbot behavior

Signed-in messages go to the deployed AI tutor with recent conversation
context, the selected lesson, and server-loaded learning records. Conversation
context is kept only for the current page session and cleared on account
change. Errors show a Retry button rather than pretending a canned response is
an AI answer. Guests receive clearly labelled built-in guidance.

The tutor can explain and guide; it does not execute code, assess project
submissions, or modify progress.

## Readable code and local checks

```powershell
npm install
npm run format
npm run format:check
npm test
npm run build
```

Formatting uses Prettier with two-space indentation. HTML template literals are
marked with `/* HTML */` so their markup is formatted too.
`tools/format-templates.mjs` can mark newly added HTML templates.

Tests use a local PostgreSQL-compatible WASM runtime and a simulated DOM.
They do not call your live database or OpenAI and do not use private keys.

The static build is written to `dist/`. Publish only that folder for the
frontend; Supabase functions are deployed separately. Changing the shared
course catalog requires rebuilding the frontend and redeploying AI functions.

## Main files

- `index.html`: dashboard layout.
- `styles.css`, `courses.css`: readable responsive styles.
- `app.js`: navigation, lessons, account UI, and chatbot UI.
- `quizzes.js`: quiz generation, questions, submission, and review UI.
- `backend.js`: Supabase client and authenticated function calls.
- `supabase/functions/_shared/course-catalog.js`: shared course material.
- `supabase/functions/generate-quiz/index.ts`: new question generation.
- `supabase/functions/submit-quiz/index.ts`: authenticated grading endpoint.
- `supabase/functions/ai-tutor/index.ts`: signed-in AI tutor used by the frontend.
- `supabase/functions/ask-ai/index.ts`: signed-in legacy Gemini endpoint.
- `supabase/migrations/`: database schema and secure grading.
- `tests/`: quiz rules, database authorization, and UI regression tests.

## Remaining limitations

Live signup, model access, AI quality, and deployment still require a real
configured account and a live smoke test. Local tests are not proof of live
deployment. Some existing non-quiz dashboard features remain prototype
features. Lesson and assignment writes still use an optimistic local cache;
there is no background offline retry queue. Do not treat this app as a
production-certified assessment or payments platform.

## Implementation references

- [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Supabase function authentication](https://supabase.com/docs/guides/functions/auth)
- [Supabase CLI setup](https://supabase.com/docs/guides/local-development/cli/getting-started)
