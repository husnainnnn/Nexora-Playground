// Demo auth rules for the Nexora Agent Playground.
//
// These mirror the validation style of the real Nexora platform: a valid
// email shape, a password of at least 8 characters with a letter and a
// number, and a 30-second lock after 5 failed sign-in attempts. The
// playground has no backend, so the check runs in the browser against one
// seeded demo account. Nothing typed here is sent anywhere.

export const DEMO_ACCOUNT = {
  name: "Husnain Sattar",
  email: "demo@cedarandco.example",
  password: "nexora2026",
};

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_SECONDS = 30;

export interface SessionUser {
  name: string;
  email: string;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export interface PasswordCheck {
  label: string;
  ok: boolean;
}

export function passwordChecks(password: string): PasswordCheck[] {
  return [
    { label: "At least 8 characters", ok: password.length >= 8 },
    { label: "Contains a letter", ok: /[A-Za-z]/.test(password) },
    { label: "Contains a number", ok: /[0-9]/.test(password) },
  ];
}

export function isStrongEnough(password: string): boolean {
  return passwordChecks(password).every((check) => check.ok);
}

export function checkDemoCredentials(
  email: string,
  password: string,
): SessionUser | null {
  if (
    email.trim().toLowerCase() === DEMO_ACCOUNT.email &&
    password === DEMO_ACCOUNT.password
  ) {
    return { name: DEMO_ACCOUNT.name, email: DEMO_ACCOUNT.email };
  }
  return null;
}
