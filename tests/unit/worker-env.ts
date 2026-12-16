import { vi } from 'vitest';

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

interface SentEmail {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
}

/**
 * A Worker env with fake bindings. Emails are recorded in `sent` instead of
 * being delivered, and `turnstileFetch` stands in for Cloudflare's
 * siteverify API: any token other than "bad-token" passes.
 */
export function createTestEnv() {
  const sent: SentEmail[] = [];

  const turnstileFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const token = (init?.body as FormData).get('response');
    const success = token !== 'bad-token';
    return Response.json({ success, 'error-codes': success ? [] : ['invalid-input-response'] });
  });

  return {
    sent,
    turnstileFetch,
    ASSETS: { fetch: vi.fn(async () => new Response('asset')) },
    CONTACT_EMAIL: {
      send: vi.fn(async (message: SentEmail) => {
        sent.push(message);
      }),
    },
    TURNSTILE_SECRET_KEY: 'test-secret',
    CONTACT_TO: 'office@example.com',
    CONTACT_FROM: 'website@example.com',
  };
}

export type TestEnv = ReturnType<typeof createTestEnv>;
