import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { validateSubmission } from '../../worker/index';
import { createTestEnv, SITEVERIFY_URL, type TestEnv } from './worker-env';

const ORIGIN = 'https://dalia-khan-dds.example';
const ENDPOINT = `${ORIGIN}/api/contact`;

const validBody = {
  firstName: 'Sarah',
  lastName: 'Johnson',
  email: 'sarah.johnson@example.com',
  phone: '(201) 555-0142',
  message: 'Hi, I would like to book a cleaning.\nAny weekday works.',
  company: '',
  turnstileToken: 'valid-token',
};

function post(body: unknown, init: { headers?: Record<string, string>; raw?: string } = {}) {
  return new Request(ENDPOINT, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...init.headers },
    body: init.raw ?? JSON.stringify(body),
  });
}

async function send(request: Request, env: TestEnv) {
  const res = await worker.fetch(request, env);
  return { res, body: (await res.json()) as { ok: boolean; error?: string } };
}

let env: TestEnv;

beforeEach(() => {
  env = createTestEnv();
  vi.stubGlobal('fetch', env.turnstileFetch);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('routing', () => {
  it('passes requests for pages through to the static assets', async () => {
    const res = await worker.fetch(new Request(`${ORIGIN}/about/`), env);
    expect(await res.text()).toBe('asset');
    expect(env.sent).toHaveLength(0);
  });

  it('accepts the endpoint with or without a trailing slash', async () => {
    const { res } = await send(new Request(`${ENDPOINT}/`, post(validBody)), env);
    expect(res.status).toBe(200);
  });
});

describe('request checks', () => {
  it('rejects methods other than POST with 405 and an Allow header', async () => {
    const res = await worker.fetch(new Request(ENDPOINT, { method: 'GET' }), env);
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
  });

  it('rejects a missing Origin header', async () => {
    const req = new Request(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    });
    const { res } = await send(req, env);
    expect(res.status).toBe(403);
  });

  it('rejects posts from another site', async () => {
    const { res } = await send(post(validBody, { headers: { Origin: 'https://evil.example' } }), env);
    expect(res.status).toBe(403);
    expect(env.sent).toHaveLength(0);
  });

  it('rejects bodies that are not JSON', async () => {
    const { res } = await send(post(null, { headers: { 'Content-Type': 'text/plain' }, raw: 'hi' }), env);
    expect(res.status).toBe(415);
  });

  it('rejects bodies over 10 KB', async () => {
    const { res, body } = await send(post({ ...validBody, message: 'x'.repeat(11_000) }), env);
    expect(res.status).toBe(413);
    expect(body.error).toBe('Message is too long.');
  });

  it('rejects malformed JSON', async () => {
    const { res, body } = await send(post(null, { raw: '{not json' }), env);
    expect(res.status).toBe(400);
    expect(body.error).toBe('Invalid request.');
  });

  it('rejects JSON that is not an object', async () => {
    const { res } = await send(post(null, { raw: 'null' }), env);
    expect(res.status).toBe(400);
  });

  it('marks responses as uncacheable JSON', async () => {
    const { res } = await send(post(validBody), env);
    expect(res.headers.get('Content-Type')).toContain('application/json');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});

describe('bot protection', () => {
  it('pretends to succeed when the honeypot is filled, but sends nothing', async () => {
    const { res, body } = await send(post({ ...validBody, company: 'Spam Inc' }), env);
    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(env.sent).toHaveLength(0);
    expect(env.turnstileFetch).not.toHaveBeenCalled();
  });

  it('rejects a missing Turnstile token without calling Cloudflare', async () => {
    const { res, body } = await send(post({ ...validBody, turnstileToken: '' }), env);
    expect(res.status).toBe(400);
    expect(body.error).toBe('Verification failed. Please try again.');
    expect(env.turnstileFetch).not.toHaveBeenCalled();
  });

  it('rejects a token Cloudflare says is invalid', async () => {
    const { res } = await send(post({ ...validBody, turnstileToken: 'bad-token' }), env);
    expect(res.status).toBe(400);
    expect(env.sent).toHaveLength(0);
  });

  it('fails closed when Cloudflare cannot be reached', async () => {
    env.turnstileFetch.mockRejectedValueOnce(new Error('network down'));
    const { res } = await send(post(validBody), env);
    expect(res.status).toBe(400);
    expect(env.sent).toHaveLength(0);
  });

  it('sends the secret, token and visitor IP to siteverify', async () => {
    await send(post(validBody, { headers: { 'CF-Connecting-IP': '203.0.113.7' } }), env);
    const [url, init] = env.turnstileFetch.mock.calls[0];
    expect(url).toBe(SITEVERIFY_URL);
    const form = init!.body as FormData;
    expect(form.get('secret')).toBe(env.TURNSTILE_SECRET_KEY);
    expect(form.get('response')).toBe('valid-token');
    expect(form.get('remoteip')).toBe('203.0.113.7');
  });
});

describe('sending the email', () => {
  it('emails the office with the visitor as Reply-To', async () => {
    const { res, body } = await send(post(validBody), env);
    expect(res.status).toBe(200);
    expect(body).toEqual({ ok: true });
    expect(env.sent).toHaveLength(1);

    const email = env.sent[0];
    expect(email.from).toBe(env.CONTACT_FROM);
    expect(email.to).toBe(env.CONTACT_TO);
    expect(email.replyTo).toBe('sarah.johnson@example.com');
    expect(email.subject).toBe('Website message from Sarah Johnson');
    expect(email.text).toContain('Name: Sarah Johnson');
    expect(email.text).toContain('Email: sarah.johnson@example.com');
    expect(email.text).toContain('Phone: (201) 555-0142');
    // Line breaks in the message survive.
    expect(email.text).toContain('Hi, I would like to book a cleaning.\nAny weekday works.');
  });

  it('says "not given" when no phone number is supplied', async () => {
    await send(post({ ...validBody, phone: '' }), env);
    expect(env.sent[0].text).toContain('Phone: not given');
  });

  it('cannot be used to inject email headers through the name', async () => {
    await send(post({ ...validBody, lastName: 'Johnson\r\nBcc: victim@example.com' }), env);
    expect(env.sent[0].subject).not.toMatch(/[\r\n]/);
  });

  it('returns 502 with a friendly message when the email service fails', async () => {
    env.CONTACT_EMAIL.send.mockRejectedValueOnce(new Error('routing down'));
    const { res, body } = await send(post(validBody), env);
    expect(res.status).toBe(502);
    expect(body.error).toBe('Your message could not be sent. Please try again later.');
  });

  it('reports validation problems to the visitor and sends nothing', async () => {
    const { res, body } = await send(post({ ...validBody, email: 'not-an-email' }), env);
    expect(res.status).toBe(400);
    expect(body.error).toBe('Please enter a valid email address.');
    expect(env.sent).toHaveLength(0);
  });
});

describe('validateSubmission', () => {
  const base = { firstName: 'Sarah', lastName: 'Johnson', email: 'sarah@example.com', message: 'Hello' };

  it('accepts a minimal valid submission and trims fields', () => {
    const result = validateSubmission({ ...base, firstName: '  Sarah  ' });
    expect(result).toEqual({ ok: true, data: { ...base, phone: '' } });
  });

  it.each(['firstName', 'lastName', 'email', 'message'])('requires %s', (field) => {
    const result = validateSubmission({ ...base, [field]: '   ' });
    expect(result).toEqual({ ok: false, error: 'Please fill in all required fields.' });
  });

  it('rejects non-string field values', () => {
    expect(validateSubmission({ ...base, firstName: 42 })).toEqual({ ok: false, error: 'Invalid request.' });
  });

  it.each([
    ['firstName', 61, 'The firstName field is too long.'],
    ['lastName', 61, 'The lastName field is too long.'],
    ['phone', 31, 'The phone field is too long.'],
    ['message', 3001, 'The message field is too long.'],
  ])('limits %s to %i characters', (field, length, error) => {
    expect(validateSubmission({ ...base, [field]: '1'.repeat(length) })).toEqual({ ok: false, error });
  });

  it.each(['plain', 'a@b', '@example.com', 'a b@example.com'])('rejects the email "%s"', (email) => {
    expect(validateSubmission({ ...base, email })).toEqual({ ok: false, error: 'Please enter a valid email address.' });
  });

  it.each(['+1 (201) 555-0142', '201.555.0142', '2015550142'])('accepts the phone "%s"', (phone) => {
    expect(validateSubmission({ ...base, phone }).ok).toBe(true);
  });

  it.each(['12345', 'call me', '201-555-0142 ext. 4'])('rejects the phone "%s"', (phone) => {
    expect(validateSubmission({ ...base, phone })).toEqual({ ok: false, error: 'Please enter a valid phone number.' });
  });

  it('turns control characters in single-line fields into spaces', () => {
    const result = validateSubmission({ ...base, firstName: 'Sa\u0000rah' });
    expect(result.ok && result.data.firstName).toBe('Sa rah');
  });

  it('keeps line breaks in the message but drops other control characters', () => {
    const result = validateSubmission({ ...base, message: 'Line one\nLine two\u0007' });
    expect(result.ok && result.data.message).toBe('Line one\nLine two');
  });
});
