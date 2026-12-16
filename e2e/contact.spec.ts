import { test, expect, errorMessage, fillForm, sendButton, turnstileWidget, visitor } from './fixtures';

test.beforeEach(async ({ page, backend: _backend }) => {
  await page.goto('/contact/');
});

test.describe('sending a message', () => {
  test('delivers the message to the office and shows the thank-you screen', async ({ page, backend }) => {
    await fillForm(page);
    await sendButton(page).click();

    // The office receives one email with everything the visitor typed.
    await expect.poll(() => backend.sent.length).toBe(1);
    const email = backend.sent[0];
    expect(email.to).toBe('office@example.com');
    expect(email.replyTo).toBe(visitor.email);
    expect(email.subject).toBe('Website message from Sarah Johnson');
    expect(email.text).toContain(`Phone: ${visitor.phone}`);
    expect(email.text).toContain(visitor.message);

    // The page sent the Turnstile token and an empty honeypot.
    expect(backend.requests[0].body).toMatchObject({ turnstileToken: 'e2e-token', company: '' });

    // The form is replaced by the thank-you screen, greeting the visitor.
    const splash = page.getByRole('status');
    await expect(page.locator('form')).toHaveCount(0);
    await expect(splash.getByRole('heading', { name: 'Thank you, Sarah!' })).toBeVisible();
    await expect(splash).toContainText(`We reply by email to ${visitor.email}.`);
    await expect(splash.getByRole('heading')).toBeFocused();
  });

  test('brings the whole thank-you screen into view below the sticky header', async ({ page }) => {
    await fillForm(page);
    await sendButton(page).click();

    const splash = page.getByRole('status');
    await expect(splash).toBeVisible();
    const headerBottom = (await page.locator('header').boundingBox())!.height;
    const viewport = page.viewportSize()!;

    // Smooth scrolling takes a moment; wait for it to settle in place.
    await expect
      .poll(async () => {
        const box = (await splash.boundingBox())!;
        return box.y >= headerBottom && box.y + box.height <= viewport.height;
      })
      .toBe(true);
    // The section heading stays visible above the card.
    await expect(page.getByRole('heading', { name: 'Send Us a Message' })).toBeInViewport();
  });

  test('shows "Sending..." and blocks double sends while the request is in flight', async ({ page, backend }) => {
    await fillForm(page);
    const { release } = backend.hold();
    await sendButton(page).click();

    await expect(sendButton(page)).toHaveText('Sending...');
    await expect(sendButton(page)).toBeDisabled();

    release();
    await expect(page.getByRole('status')).toBeVisible();
    expect(backend.requests).toHaveLength(1);
  });

  test('"Send another message" returns an empty form that can be sent again', async ({ page, backend }) => {
    await fillForm(page);
    await sendButton(page).click();
    await page.getByRole('button', { name: 'Send another message' }).click();

    await expect(page.getByLabel('First name')).toBeFocused();
    for (const label of ['First name', 'Last name', 'Email', 'Phone', 'Message']) {
      await expect(page.getByLabel(label)).toHaveValue('');
    }

    // The visitor sees a Turnstile widget again, and once it has verified
    // them the send button turns on. Exactly one widget: the old one, which
    // left with the first form, was removed rather than left behind.
    await expect(turnstileWidget(page)).toHaveCount(1);
    await expect(turnstileWidget(page)).toBeVisible();
    await expect(sendButton(page)).toBeEnabled();
    expect(await page.evaluate(() => (window as any).__turnstile.removes)).toBe(1);

    await fillForm(page, { firstName: 'Omar', lastName: 'Ali', email: 'omar@example.com' });
    await sendButton(page).click();
    await expect(page.getByRole('heading', { name: 'Thank you, Omar!' })).toBeVisible();
    expect(backend.sent.map((e) => e.replyTo)).toEqual([visitor.email, 'omar@example.com']);
  });

  test('"Back to home" opens the landing page at the top', async ({ page }) => {
    await fillForm(page);
    await sendButton(page).click();
    await expect(page.getByRole('status')).toBeVisible();

    await page.getByRole('link', { name: 'Back to home' }).click();
    await expect(page).toHaveURL(/\/$/);
    // The landing page's hero heading is in view, not a spot halfway down
    // carried over from where the thank-you screen had scrolled to.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dalia Khan, DDS');
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('the Turnstile widget is shown to the visitor before sending', async ({ page }) => {
    await expect(turnstileWidget(page)).toBeVisible();
    await expect(turnstileWidget(page)).toHaveCount(1);
  });

  test('works without a phone number', async ({ page, backend }) => {
    await fillForm(page, { phone: '' });
    await sendButton(page).click();
    await expect(page.getByRole('status')).toBeVisible();
    expect(backend.sent[0].text).toContain('Phone: not given');
  });
});

test.describe('before sending', () => {
  test('keeps the send button disabled until Turnstile has verified the visitor', async ({ page }) => {
    // Turnstile's callback fires shortly after load; just after load it must be disabled.
    await page.reload();
    await expect(sendButton(page)).toBeDisabled();
    await expect(sendButton(page)).toBeEnabled();
  });

  test('disables sending again if the Turnstile token expires', async ({ page }) => {
    await expect(sendButton(page)).toBeEnabled();
    await page.evaluate(() => (window as any).__turnstile.options['expired-callback']());
    await expect(sendButton(page)).toBeDisabled();
  });

  test('does not send when required fields are empty', async ({ page, backend }) => {
    await expect(sendButton(page)).toBeEnabled();
    await sendButton(page).click();

    // The browser's own validation stops the submit.
    expect(await page.getByLabel('First name').evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    expect(backend.requests).toHaveLength(0);
  });

  test('does not send an invalid email address', async ({ page, backend }) => {
    await fillForm(page, { email: 'sarah-at-example' });
    await sendButton(page).click();
    expect(await page.getByLabel('Email').evaluate((el: HTMLInputElement) => el.validity.typeMismatch)).toBe(true);
    expect(backend.requests).toHaveLength(0);
  });

  test('stops typing at each field\'s limit', async ({ page }) => {
    await page.getByLabel('First name').fill('x'.repeat(100));
    await expect(page.getByLabel('First name')).toHaveValue('x'.repeat(60));
  });
});

test.describe('when something goes wrong', () => {
  test('shows the server\'s validation message and keeps what was typed', async ({ page, backend }) => {
    // type="tel" has no browser check, so the Worker catches this one.
    await fillForm(page, { phone: 'call me anytime' });
    await sendButton(page).click();

    await expect(errorMessage(page)).toHaveText('Please enter a valid phone number.');
    await expect(page.getByLabel('Message')).toHaveValue(visitor.message);
    expect(backend.sent).toHaveLength(0);
  });

  test.describe('with a Turnstile token Cloudflare rejects', () => {
    test.use({ turnstileToken: 'bad-token' });

    test('asks the visitor to try again', async ({ page, backend }) => {
      await fillForm(page);
      await sendButton(page).click();
      await expect(errorMessage(page)).toHaveText('Verification failed. Please try again.');
      expect(backend.sent).toHaveLength(0);
      // A fresh token is requested for the next attempt.
      expect(await page.evaluate(() => (window as any).__turnstile.resets)).toBe(1);
    });
  });

  test('explains when the email service is down', async ({ page, backend }) => {
    backend.emailFails = true;
    await fillForm(page);
    await sendButton(page).click();
    await expect(errorMessage(page)).toHaveText('Your message could not be sent. Please try again later.');
    await expect(page.getByLabel('First name')).toHaveValue(visitor.firstName);
  });

  test('explains when the connection drops, and lets the visitor retry', async ({ page, backend }) => {
    backend.dropNextRequest();
    await fillForm(page);
    await sendButton(page).click();
    await expect(errorMessage(page)).toContainText('check your connection');

    await sendButton(page).click();
    await expect(page.getByRole('status')).toBeVisible();
    await expect(errorMessage(page)).toHaveCount(0);
    expect(backend.sent).toHaveLength(1);
  });
});

test.describe('spam protection', () => {
  test('a bot filling the hidden field sees success, but nothing is emailed', async ({ page, backend }) => {
    await fillForm(page);
    await page.locator('#company').fill('Cheap SEO Ltd', { force: true });
    await sendButton(page).click();

    await expect(page.getByRole('status')).toBeVisible();
    expect(backend.requests[0].body.company).toBe('Cheap SEO Ltd');
    expect(backend.sent).toHaveLength(0);
  });

  test('the hidden field is out of reach for keyboard and screen reader users', async ({ page }) => {
    const honeypot = page.locator('#company');
    await expect(honeypot).toHaveAttribute('tabindex', '-1');
    await expect(honeypot.locator('xpath=ancestor::*[@aria-hidden="true"]')).toHaveCount(1);
  });
});

test.describe('motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the thank-you screen does not animate for visitors who prefer reduced motion', async ({ page }) => {
    await fillForm(page);
    await sendButton(page).click();
    const heading = page.getByRole('heading', { name: 'Thank you, Sarah!' });
    await expect(heading).toBeVisible();
    expect(await heading.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
    expect(await heading.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });
});
