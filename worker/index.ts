/**
 * Cloudflare Worker for dalia-khan-dds.
 *
 * Static pages are served straight from ./out by Cloudflare's asset handler;
 * this script only runs for paths with no matching file. It handles one
 * endpoint, POST /api/contact, which emails a contact form message to the
 * office through Cloudflare Email Routing.
 *
 * Defences, in the order they run:
 *   1. Only POST with a JSON body under 10 KB is accepted.
 *   2. The Origin header must be this site (blocks cross-site posts).
 *   3. A hidden honeypot field must be empty (cheap bot filter).
 *   4. A Cloudflare Turnstile token is verified server-side.
 *   5. Fields are length-checked and stripped of control characters.
 *   6. The email is plain text only and goes to one address kept in a secret.
 * Rate limiting is added in the Cloudflare dashboard (see README).
 */

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  CONTACT_EMAIL: {
    send(message: {
      from: string;
      to: string;
      replyTo?: string;
      subject: string;
      text: string;
    }): Promise<unknown>;
  };
  /** Turnstile secret key (wrangler secret put TURNSTILE_SECRET_KEY). */
  TURNSTILE_SECRET_KEY: string;
  /** Office inbox, verified in Email Routing (wrangler secret put CONTACT_TO). */
  CONTACT_TO: string;
  /** Sender on a domain onboarded to Email Routing, e.g. website@example.com. */
  CONTACT_FROM: string;
}

interface ContactSubmission {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  message: string;
}

const MAX_BODY_BYTES = 10_000;

const LIMITS: Record<keyof ContactSubmission, number> = {
  firstName: 60,
  lastName: 60,
  email: 254,
  phone: 30,
  message: 3000,
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact' || url.pathname === '/api/contact/') {
      return handleContact(request, env, url);
    }
    return env.ASSETS.fetch(request);
  },
};

async function handleContact(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  const origin = request.headers.get('Origin');
  if (!origin || origin !== url.origin) {
    return json({ ok: false, error: 'Forbidden.' }, 403);
  }

  if (!(request.headers.get('Content-Type') ?? '').includes('application/json')) {
    return json({ ok: false, error: 'Unsupported content type.' }, 415);
  }

  const declaredLength = Number(request.headers.get('Content-Length') ?? '0');
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Message is too long.' }, 413);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Message is too long.' }, 413);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) throw new Error('not an object');
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }

  // Honeypot: real visitors never see or fill this field. Pretend success so
  // bots get no signal to adapt to.
  if (typeof body.company === 'string' && body.company.trim() !== '') {
    return json({ ok: true }, 200);
  }

  const token = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  if (!(await verifyTurnstile(token, ip, env.TURNSTILE_SECRET_KEY))) {
    return json({ ok: false, error: 'Verification failed. Please try again.' }, 400);
  }

  const result = validateSubmission(body);
  if (!result.ok) {
    return json({ ok: false, error: result.error }, 400);
  }
  const data = result.data;

  try {
    await env.CONTACT_EMAIL.send({
      from: env.CONTACT_FROM,
      to: env.CONTACT_TO,
      // Lets the office answer with the Reply button. Safe as a header value:
      // validateSubmission has already checked the format and removed control
      // characters, so it cannot carry a line break.
      replyTo: data.email,
      subject: `Website message from ${data.firstName} ${data.lastName}`,
      text: [
        `Name: ${data.firstName} ${data.lastName}`,
        `Email: ${data.email}`,
        `Phone: ${data.phone || 'not given'}`,
        '',
        data.message,
        '',
        '-- Sent from the contact form on the website. Replying to this email goes to the address above.',
      ].join('\n'),
    });
  } catch (err) {
    console.error('Contact email failed', err);
    return json({ ok: false, error: 'Your message could not be sent. Please try again later.' }, 502);
  }

  return json({ ok: true }, 200);
}

/**
 * Checks and cleans the submitted fields. Returns the cleaned data, or the
 * first problem found as a message safe to show the visitor.
 */
export function validateSubmission(
  body: Record<string, unknown>
): { ok: true; data: ContactSubmission } | { ok: false; error: string } {
  const data = {} as ContactSubmission;
  for (const field of Object.keys(LIMITS) as (keyof ContactSubmission)[]) {
    const value = body[field];
    if (value !== undefined && typeof value !== 'string') {
      return { ok: false, error: 'Invalid request.' };
    }
    // Single-line fields lose all control characters (no header tricks);
    // the message keeps its line breaks.
    const cleaned =
      field === 'message'
        ? (value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
        : (value ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
    if (cleaned.length > LIMITS[field]) {
      return { ok: false, error: `The ${field === 'message' ? 'message' : field} field is too long.` };
    }
    data[field] = cleaned;
  }

  if (!data.firstName || !data.lastName || !data.email || !data.message) {
    return { ok: false, error: 'Please fill in all required fields.' };
  }
  if (!EMAIL_PATTERN.test(data.email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (data.phone && !/^[0-9+()\-.\s]{7,30}$/.test(data.phone)) {
    return { ok: false, error: 'Please enter a valid phone number.' };
  }
  return { ok: true, data };
}

async function verifyTurnstile(token: string, ip: string, secret: string): Promise<boolean> {
  if (!token || !secret) {
    console.error('Turnstile skipped', { hasToken: !!token, hasSecret: !!secret });
    return false;
  }
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
    });
    const outcome = (await res.json()) as {
      success?: boolean;
      hostname?: string;
      'error-codes'?: string[];
    };
    if (outcome.success !== true) {
      console.error('Turnstile rejected', {
        errors: outcome['error-codes'],
        hostname: outcome.hostname,
        hasSecret: secret.length > 0,
        secretLength: secret.length,
      });
    }
    return outcome.success === true;
  } catch (err) {
    console.error('Turnstile verification failed', err);
    return false;
  }
}

function json(payload: unknown, status: number, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}
