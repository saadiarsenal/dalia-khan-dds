import { test as base, expect, type Page } from '@playwright/test';
import worker from '../worker/index';

/**
 * End-to-end fixture for the contact form.
 *
 * The browser runs the real Next.js page. Requests to /api/contact are handed
 * to the real Worker (worker/index.ts), so origin checks, the honeypot,
 * Turnstile verification and validation all run exactly as in production.
 * Only the edges are faked:
 *   - Cloudflare's Turnstile script in the browser (it needs the internet),
 *   - Cloudflare's siteverify API called by the Worker,
 *   - the Email Routing binding, which records emails instead of sending.
 */

export interface SentEmail {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
}

interface ContactBackend {
  /** Emails the Worker handed to Email Routing. */
  sent: SentEmail[];
  /** Every request the page made to /api/contact. */
  requests: { body: Record<string, unknown> }[];
  /** Make the email binding throw, as if Email Routing were down. */
  emailFails: boolean;
  /** Hold API responses until release() is called. */
  hold(): { release: () => void };
  /** Make the next API request fail at the network level. */
  dropNextRequest(): void;
}

/** The token the fake Turnstile widget hands out. "bad-token" fails siteverify. */
type TurnstileToken = string;

const TURNSTILE_STUB = `
  // Behaves like the real widget where it matters: it draws into its
  // container, removed widgets are gone for good, and a widget only issues
  // a token while it is actually on the page.
  window.__turnstile = { renders: 0, resets: 0, removes: 0, widgets: {}, options: null };
  let nextId = 1;
  function issueToken(id) {
    setTimeout(() => {
      const w = window.__turnstile.widgets[id];
      if (w && w.container.isConnected) w.options.callback(window.__turnstileToken);
    }, 50);
  }
  window.turnstile = {
    render(container, options) {
      const id = 'widget-' + nextId++;
      const box = document.createElement('div');
      box.setAttribute('data-testid', 'turnstile-widget');
      box.textContent = 'Turnstile (test)';
      container.appendChild(box);
      window.__turnstile.widgets[id] = { container, options, box };
      window.__turnstile.renders++;
      window.__turnstile.options = options;
      issueToken(id);
      return id;
    },
    reset(id) {
      if (!window.__turnstile.widgets[id]) throw new Error('reset() on unknown widget ' + id);
      window.__turnstile.resets++;
      issueToken(id);
    },
    remove(id) {
      const w = window.__turnstile.widgets[id];
      if (!w) return;
      w.box.remove();
      delete window.__turnstile.widgets[id];
      window.__turnstile.removes++;
    },
  };
`;

export const test = base.extend<{ turnstileToken: TurnstileToken; backend: ContactBackend }>({
  turnstileToken: ['e2e-token', { option: true }],

  backend: async ({ page, turnstileToken }, use) => {
    const sent: SentEmail[] = [];
    const requests: ContactBackend['requests'] = [];
    let gate: Promise<void> | null = null;
    let dropNext = false;

    const backend: ContactBackend = {
      sent,
      requests,
      emailFails: false,
      hold() {
        let release!: () => void;
        gate = new Promise<void>((resolve) => (release = resolve));
        return { release: () => { gate = null; release(); } };
      },
      dropNextRequest() {
        dropNext = true;
      },
    };

    const env = {
      ASSETS: { fetch: async () => new Response('not used', { status: 404 }) },
      CONTACT_EMAIL: {
        async send(message: SentEmail) {
          if (backend.emailFails) throw new Error('Email Routing unavailable');
          sent.push(message);
        },
      },
      TURNSTILE_SECRET_KEY: 'e2e-secret',
      CONTACT_TO: 'office@example.com',
      CONTACT_FROM: 'website@example.com',
    };

    // The Worker calls fetch() to verify Turnstile tokens; answer it locally.
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).startsWith('https://challenges.cloudflare.com/turnstile/v0/siteverify')) {
        const token = (init?.body as FormData).get('response');
        return Response.json({ success: token !== 'bad-token' });
      }
      return realFetch(input, init);
    }) as typeof fetch;

    // Keep the Worker's expected error logs out of the test output.
    const realConsoleError = console.error;
    console.error = () => {};

    await page.addInitScript(`window.__turnstileToken = ${JSON.stringify(turnstileToken)};`);
    await page.route('https://challenges.cloudflare.com/turnstile/**', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: TURNSTILE_STUB })
    );

    await page.route('**/api/contact', async (route) => {
      const req = route.request();
      requests.push({ body: req.postDataJSON() ?? {} });
      if (dropNext) {
        dropNext = false;
        return route.abort('connectionreset');
      }
      if (gate) await gate;

      const response = await worker.fetch(
        new Request(req.url(), {
          method: req.method(),
          headers: await req.allHeaders(),
          body: req.postData() ?? undefined,
        }),
        env
      );
      await route.fulfill({
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: await response.text(),
      });
    });

    await use(backend);

    globalThis.fetch = realFetch;
    console.error = realConsoleError;
  },
});

export { expect };

export const visitor = {
  firstName: 'Sarah',
  lastName: 'Johnson',
  email: 'sarah.johnson@example.com',
  phone: '(201) 555-0142',
  message: 'Hi, I would like to book a cleaning and check-up.\nAny weekday morning works.',
};

export async function fillForm(page: Page, values: Partial<typeof visitor> = {}) {
  const data = { ...visitor, ...values };
  await page.getByLabel('First name').fill(data.firstName);
  await page.getByLabel('Last name').fill(data.lastName);
  await page.getByLabel('Email').fill(data.email);
  await page.getByLabel('Phone').fill(data.phone);
  await page.getByLabel('Message').fill(data.message);
}

export function sendButton(page: Page) {
  return page.getByRole('button', { name: /send message|sending/i });
}

/** The form's error message. Scoped to <main>: Next.js adds its own hidden role="alert" route announcer. */
/** The Turnstile widget as drawn on the page (by the stub above). */
export function turnstileWidget(page: Page) {
  return page.getByTestId('turnstile-widget');
}

export function errorMessage(page: Page) {
  return page.locator('main').getByRole('alert');
}
