import { profile } from '../lib/profile';

type Kind = 'sending' | 'sent' | 'failed';

const FAILED = `That didn't send. Please try again, or email me at ${profile.email}.`;

/**
 * Sends the contact form without leaving the page. If this script never
 * runs, the form still posts normally and the browser does the checking.
 */
export function initContactForm() {
  const form = document.querySelector<HTMLFormElement>('#contact-form');
  const result = document.querySelector<HTMLElement>('#form-result');
  const button = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!form || !result || !button) return;
  form.noValidate = true;

  const say = (kind: Kind, message: string) => {
    result.dataset.kind = kind;
    result.textContent = message;
    result.hidden = false;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    form.classList.add('tried');
    if (!form.checkValidity()) {
      form.querySelector<HTMLElement>(':invalid')?.focus();
      return;
    }

    button.disabled = true;
    say('sending', 'Sending your message...');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!response.ok) throw new Error(`Form service answered ${response.status}`);
      form.reset();
      form.classList.remove('tried');
      say('sent', "Thank you, your message is on its way. I'll get back to you within 24 hours.");
    } catch (error) {
      console.error(error);
      say('failed', FAILED);
    } finally {
      button.disabled = false;
    }
  });
}
