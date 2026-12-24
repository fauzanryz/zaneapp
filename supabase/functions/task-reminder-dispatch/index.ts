import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

import { buildTaskReminderMessage } from '../_shared/task-reminder.ts';

type ReminderClaim = {
  task_id: string;
  user_id: string;
  reminder_at: string;
};

type PushToken = {
  id: string;
  expo_push_token: string;
};

type ExpoTicket = {
  status: 'ok' | 'error';
  details?: { error?: unknown };
};

type ExpoPushMessage = {
  to: string;
  sound: string;
  title: string;
  body: string;
  channelId: string;
};

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_PUSH_TOKEN_PATTERN = /^(?:ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]+\]$/;
const EXPO_BATCH_SIZE = 100;

function jsonResponse(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readClaims(value: unknown): ReminderClaim[] {
  if (!Array.isArray(value)) {
    throw new Error('Reminder claims response is invalid.');
  }
  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.task_id !== 'string' ||
      typeof item.user_id !== 'string' ||
      typeof item.reminder_at !== 'string' ||
      Number.isNaN(new Date(item.reminder_at).getTime())
    ) {
      throw new Error('Reminder claim is invalid.');
    }
    return {
      task_id: item.task_id,
      user_id: item.user_id,
      reminder_at: item.reminder_at,
    };
  });
}

function readPushTokens(value: unknown): PushToken[] {
  if (!Array.isArray(value)) {
    throw new Error('Push token response is invalid.');
  }
  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.expo_push_token !== 'string' ||
      !EXPO_PUSH_TOKEN_PATTERN.test(item.expo_push_token)
    ) {
      throw new Error('Push token record is invalid.');
    }
    return { id: item.id, expo_push_token: item.expo_push_token };
  });
}

function readExpoTickets(value: unknown, expectedCount: number): ExpoTicket[] {
  if (!isRecord(value) || !Array.isArray(value.data) || value.data.length !== expectedCount) {
    throw new Error('Expo Push Service returned an invalid ticket response.');
  }
  return value.data.map((item) => {
    if (!isRecord(item) || (item.status !== 'ok' && item.status !== 'error')) {
      throw new Error('Expo Push Service returned an invalid ticket.');
    }
    if (item.details !== undefined && !isRecord(item.details)) {
      throw new Error('Expo Push Service returned invalid ticket details.');
    }
    const details = isRecord(item.details) ? item.details : undefined;
    return {
      status: item.status,
      ...(details ? { details: { error: details.error } } : {}),
    };
  });
}

async function requestExpoTickets(
  messages: ExpoPushMessage[],
  expoAccessToken: string
): Promise<ExpoTicket[]> {
  const tickets: ExpoTicket[] = [];
  for (let offset = 0; offset < messages.length; offset += EXPO_BATCH_SIZE) {
    const batch = messages.slice(offset, offset + EXPO_BATCH_SIZE);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          Authorization: `Bearer ${expoAccessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(batch),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`Expo Push Service returned status ${response.status}.`);
      }
      tickets.push(...readExpoTickets(await response.json(), batch.length));
    } finally {
      clearTimeout(timeout);
    }
  }
  return tickets;
}

async function verifyCronSecret(provided: string, expected: string) {
  const encoder = new TextEncoder();
  const [providedDigest, expectedDigest] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const providedBytes = new Uint8Array(providedDigest);
  const expectedBytes = new Uint8Array(expectedDigest);
  let difference = 0;
  for (let index = 0; index < providedBytes.length; index += 1) {
    difference |= providedBytes[index] ^ expectedBytes[index];
  }
  return difference === 0;
}

const taskReminderHandler = withSupabase(
  { auth: 'none' },
  async (request, context) => {
    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Metode permintaan tidak didukung.' }, 405);
    }

    const cronSecret = Deno.env.get('TASK_REMINDER_CRON_SECRET');
    const authorizationMatch = (request.headers.get('authorization') ?? '').match(
      /^Bearer\s+(.+)$/i
    );
    if (
      !cronSecret ||
      !authorizationMatch ||
      !(await verifyCronSecret(authorizationMatch[1], cronSecret))
    ) {
      return jsonResponse({ error: 'Permintaan tidak terautentikasi.' }, 401);
    }

    const expoAccessToken = Deno.env.get('EXPO_ACCESS_TOKEN');
    if (!expoAccessToken) {
      console.error('Task reminder dispatch is missing the Expo access token.');
      return jsonResponse(
        { error: 'Pengingat belum dikonfigurasi oleh pengelola aplikasi.' },
        503
      );
    }

    const { data: rawClaims, error: claimsError } =
      await context.supabaseAdmin.rpc('claim_due_task_reminders', { p_limit: 25 });
    if (claimsError) {
      console.error('Task reminder claims could not be loaded.', claimsError.code);
      return jsonResponse({ error: 'Pengingat gagal diproses. Akan dicoba kembali.' }, 500);
    }

    let claims: ReminderClaim[];
    try {
      claims = readClaims(rawClaims);
    } catch (error) {
      console.error(
        'Task reminder claims response was invalid.',
        error instanceof Error ? error.message : 'Unknown error'
      );
      return jsonResponse({ error: 'Pengingat gagal diproses. Akan dicoba kembali.' }, 500);
    }

    let failures = 0;
    for (const claim of claims) {
      try {
        const { data: rawTokens, error: tokenError } = await context.supabaseAdmin
          .from('app_push_tokens')
          .select('id, expo_push_token')
          .eq('user_id', claim.user_id);
        if (tokenError) {
          throw new Error(`Push token lookup failed (${tokenError.code}).`);
        }
        const tokens = readPushTokens(rawTokens);

        if (tokens.length > 0) {
          const messages = tokens.map((token) =>
            buildTaskReminderMessage(token.expo_push_token)
          );
          const tickets = await requestExpoTickets(messages, expoAccessToken);
          let acceptedCount = 0;
          let retryableFailureCount = 0;

          for (const [index, ticket] of tickets.entries()) {
            if (ticket.status === 'ok') {
              acceptedCount += 1;
              continue;
            }
            if (ticket.details?.error === 'DeviceNotRegistered') {
              const { error } = await context.supabaseAdmin
                .from('app_push_tokens')
                .delete()
                .eq('id', tokens[index].id);
              if (error) {
                throw new Error(`Invalid push token cleanup failed (${error.code}).`);
              }
            } else {
              retryableFailureCount += 1;
            }
          }

          if (acceptedCount === 0 && retryableFailureCount > 0) {
            const { error } = await context.supabaseAdmin.rpc('release_task_reminder', {
              p_task_id: claim.task_id,
            });
            if (error) {
              throw new Error(`Reminder retry scheduling failed (${error.code}).`);
            }
            failures += 1;
            continue;
          }
        }

        const { error: advanceError } = await context.supabaseAdmin.rpc(
          'advance_task_reminder',
          {
            p_task_id: claim.task_id,
            p_expected_at: claim.reminder_at,
          }
        );
        if (advanceError) {
          throw new Error(`Reminder schedule advancement failed (${advanceError.code}).`);
        }
      } catch (error) {
        const { error: releaseError } = await context.supabaseAdmin.rpc(
          'release_task_reminder',
          { p_task_id: claim.task_id }
        );
        if (releaseError) {
          console.error('Task reminder claim release failed.', releaseError.code);
        }
        console.error(
          'Task reminder delivery attempt failed.',
          error instanceof Error ? error.message : 'Unknown error'
        );
        failures += 1;
      }
    }

    return failures > 0
      ? jsonResponse({ error: 'Sebagian pengingat gagal diproses dan akan dicoba kembali.' }, 502)
      : jsonResponse({ processed: claims.length });
  }
);

Deno.serve(taskReminderHandler);
