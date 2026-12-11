import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from './cors.ts';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: corsHeaders });
}

export function preflight(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return json({ error: 'Use POST for this endpoint.' }, 405);
  }
  return null;
}

export async function readBody(request: Request) {
  const text = await request.text();
  if (text.length > 16000) throw new HttpError(413, 'Request is too large.');
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new HttpError(400, 'Send a JSON object.');
  }
}

export async function authenticate(request: Request) {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Please log in to continue.');
  }
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new HttpError(503, 'The backend is not configured yet.');
  const admin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // Verify the actual user token; never accept a user ID from the browser.
  const { data, error } = await admin.auth.getUser(authorization.slice(7));
  if (error || !data.user)
    throw new HttpError(401, 'Your session expired. Please log in again.');
  return { admin, user: data.user };
}

export async function consumeLimit(
  admin: any,
  userId: string,
  action: string,
  limit: number,
) {
  const { data, error } = await admin.rpc('consume_ai_quota', {
    p_user_id: userId,
    p_action: action,
    p_limit: limit,
  });
  if (error) throw new HttpError(503, 'Apply the latest database migration first.');
  if (!data) throw new HttpError(429, 'Hourly AI limit reached. Please try again later.');
}

export function failure(error: unknown) {
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  // Do not expose provider responses, credentials, or database details to the browser.
  console.error(
    'SkillUp request failed:',
    error instanceof Error ? error.name : 'Unknown error',
  );
  return json(
    { error: 'The service could not complete this request. Please try again.' },
    502,
  );
}
