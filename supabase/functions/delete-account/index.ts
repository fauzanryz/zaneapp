import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

function getUserIdFromClaims(claims: unknown) {
  if (typeof claims !== 'object' || claims === null) {
    return null;
  }
  const record = claims as Record<string, unknown>;
  return typeof record.sub === 'string' && record.sub.length > 0 ? record.sub : null;
}

const authenticatedHandler = withSupabase(
  { auth: 'user' },
  async (request: Request, context) => {
    const userId = getUserIdFromClaims(context.userClaims);
    if (!userId) {
      return jsonResponse({ error: 'Sesi tidak valid. Masuk ulang lalu coba lagi.' }, 401);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Permintaan tidak valid.' }, 400);
    }
    const confirmEmail =
      typeof body === 'object' && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).confirmEmail
        : null;
    if (typeof confirmEmail !== 'string' || confirmEmail.length === 0 || confirmEmail.length > 254) {
      return jsonResponse({ error: 'Email konfirmasi wajib diisi.' }, 400);
    }

    const { data: userData, error: userError } =
      await context.supabaseAdmin.auth.admin.getUserById(userId);
    if (userError || !userData.user) {
      console.error('Delete account lookup failed', userError?.code ?? 'missing-user');
      return jsonResponse({ error: 'Akun tidak dapat diverifikasi. Coba lagi nanti.' }, 500);
    }

    const email = userData.user.email;
    if (!email || email.toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      return jsonResponse({ error: 'Email konfirmasi tidak cocok dengan akun ini.' }, 400);
    }

    const { error: deleteError } = await context.supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteError) {
      console.error('Delete account failed', deleteError.code);
      return jsonResponse({ error: 'Akun gagal dihapus. Coba lagi nanti.' }, 500);
    }

    return jsonResponse({ deleted: true });
  }
);

export default {
  fetch: async (request: Request) => {
    if (request.method === 'OPTIONS') {
      return new Response('ok', { headers: CORS_HEADERS });
    }

    let response: Response;
    try {
      response = await authenticatedHandler(request);
    } catch {
      response = jsonResponse({ error: 'Terjadi kesalahan saat menghapus akun.' }, 500);
    }

    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(CORS_HEADERS)) {
      headers.set(name, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
