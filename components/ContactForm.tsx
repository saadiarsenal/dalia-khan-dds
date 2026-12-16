'use client';

import Link from 'next/link';
import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

// Public Turnstile site key, set at build time (see README). Without it the
// form stays disabled rather than accepting unprotected submissions.
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

declare global {
  interface Window {
    turnstile?: {
      render(
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ): string;
      reset(widgetId?: string): void;
      remove(widgetId: string): void;
    };
  }
}

const emptyForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  message: '',
};

export default function ContactForm() {
  const [formData, setFormData] = useState(emptyForm);
  // Honeypot: hidden from people, bots tend to fill it in.
  const [company, setCompany] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  // Kept separately because the form is cleared on success.
  const [sentTo, setSentTo] = useState({ firstName: '', email: '' });
  const successCard = useRef<HTMLDivElement>(null);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const firstField = useRef<HTMLInputElement>(null);
  const returningToForm = useRef(false);

  const widgetContainer = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  const [turnstileReady, setTurnstileReady] = useState(false);
  const formVisible = submitStatus !== 'success';

  // The widget lives inside the form, and the form is swapped out for the
  // thank-you screen after a send. So draw a widget every time the form is
  // on screen, and remove it when the form goes, or "Send another message"
  // would bring back a form with no widget and a send button that never
  // turns on.
  useEffect(() => {
    const container = widgetContainer.current;
    if (!formVisible || !turnstileReady || !window.turnstile || !container) return;
    const id = window.turnstile.render(container, {
      sitekey: TURNSTILE_SITE_KEY,
      callback: (token) => setTurnstileToken(token),
      'expired-callback': () => setTurnstileToken(''),
      'error-callback': () => setTurnstileToken(''),
    });
    widgetId.current = id;
    return () => {
      window.turnstile?.remove(id);
      widgetId.current = null;
      setTurnstileToken('');
    };
  }, [formVisible, turnstileReady]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');
    let sent = false;

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, company, turnstileToken }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };

      if (response.ok && result.ok) {
        setSentTo({ firstName: formData.firstName, email: formData.email });
        sent = true;
        setSubmitStatus('success');
        setFormData(emptyForm);
      } else {
        setSubmitStatus('error');
        setErrorMessage(result.error ?? 'There was an error sending your message. Please try again.');
      }
    } catch {
      setSubmitStatus('error');
      setErrorMessage('There was an error sending your message. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
      // Each Turnstile token works once, so get a fresh one for the next try.
      // (After a successful send the widget is removed with the form instead.)
      setTurnstileToken('');
      if (!sent && widgetId.current) window.turnstile?.reset(widgetId.current);
    }
  };

  useEffect(() => {
    if (submitStatus === 'success') {
      // The splash is shorter than the form it replaces, so the page can end
      // up scrolled past it (or with it under the sticky header). Bring it
      // into view, then move focus so screen reader users hear it.
      const card = successCard.current;
      if (card) {
        // Prefer the section around the form (its heading included), so the
        // page keeps its layout instead of starting halfway down a column.
        const target = card.closest<HTMLElement>('[data-scroll-anchor]') ?? card;
        const { top } = target.getBoundingClientRect();
        const { bottom } = card.getBoundingClientRect();
        const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 0;
        if (top < headerHeight || bottom > window.innerHeight) {
          const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
      }
      successHeading.current?.focus({ preventScroll: true });
    } else if (submitStatus === 'idle' && returningToForm.current) {
      returningToForm.current = false;
      firstField.current?.focus();
    }
  }, [submitStatus]);

  if (!TURNSTILE_SITE_KEY) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
        The contact form is not available yet. Please check back soon.
      </div>
    );
  }

  if (submitStatus === 'success') {
    return (
      <div
        ref={successCard}
        role="status"
        className="splash-card scroll-mt-24 relative overflow-hidden rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-emerald-50 px-6 py-12 text-center shadow-lg sm:px-10"
      >
        <div aria-hidden="true" className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-primary-100/60 blur-2xl" />
        <div aria-hidden="true" className="absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-emerald-100/70 blur-2xl" />

        <div className="relative">
          <div className="splash-ring mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100">
            <svg viewBox="0 0 52 52" className="h-14 w-14" fill="none" stroke="#059669" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle className="splash-circle" cx="26" cy="26" r="23" />
              <path className="splash-tick" d="M15 27l8 8 14-16" />
            </svg>
          </div>

          <h3 ref={successHeading} tabIndex={-1} className="splash-fade text-3xl font-bold text-gray-900 outline-none" style={{ animationDelay: '0.5s' }}>
            Thank you{sentTo.firstName ? `, ${sentTo.firstName}` : ''}!
          </h3>
          <p className="splash-fade mt-3 text-lg text-gray-600" style={{ animationDelay: '0.65s' }}>
            Your message is on its way to Dr. Khan&apos;s office.
          </p>

          <ol className="splash-fade mx-auto mt-8 max-w-sm space-y-3 text-left text-gray-700" style={{ animationDelay: '0.8s' }}>
            {[
              'The office reads your message.',
              <>We reply by email to <span className="font-medium text-gray-900 [overflow-wrap:anywhere]">{sentTo.email}</span>.</>,
              'We help you find a time that works.',
            ].map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white">{i + 1}</span>
                <span className="min-w-0">{step}</span>
              </li>
            ))}
          </ol>

          <div className="splash-fade mt-10 flex flex-col justify-center gap-3 sm:flex-row" style={{ animationDelay: '0.95s' }}>
            <Link
              href="/"
              // Stop any scroll still in flight from the splash coming into view,
              // so the landing page always opens at its top.
              onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Back to home
            </Link>
            <button
              type="button"
              onClick={() => {
                returningToForm.current = true;
                setSubmitStatus('idle');
              }}
              className="rounded-lg border border-gray-300 bg-white px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              Send another message
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setTurnstileReady(true)}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-2">
            First name *
          </label>
          <input
            type="text"
            id="firstName"
            ref={firstField}
            name="firstName"
            required
            maxLength={60}
            autoComplete="given-name"
            value={formData.firstName}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-2">
            Last name *
          </label>
          <input
            type="text"
            id="lastName"
            name="lastName"
            required
            maxLength={60}
            autoComplete="family-name"
            value={formData.lastName}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
          Email *
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          maxLength={254}
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
          Phone
        </label>
        <input
          type="tel"
          id="phone"
          name="phone"
          maxLength={30}
          autoComplete="tel"
          value={formData.phone}
          onChange={handleChange}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
          Message *
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          maxLength={3000}
          value={formData.message}
          onChange={handleChange}
          aria-describedby="message-note"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <p id="message-note" className="mt-2 text-sm text-gray-600">
          Please don&apos;t include medical history, insurance numbers or other health details. The office will follow up with you directly.
        </p>
      </div>

      {/* Honeypot field: kept off-screen and out of the tab order. */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor="company">Company</label>
        <input
          type="text"
          id="company"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />
      </div>

      <div ref={widgetContainer} />

      {submitStatus === 'error' && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">
          {errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || !turnstileToken}
        className="w-full bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSubmitting ? 'Sending...' : 'Send message'}
      </button>
    </form>
  );
}
