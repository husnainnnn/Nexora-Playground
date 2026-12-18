"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  checkDemoCredentials,
  DEMO_ACCOUNT,
  isStrongEnough,
  isValidEmail,
  LOCK_SECONDS,
  MAX_FAILED_ATTEMPTS,
  passwordChecks,
} from "@/lib/auth";
import { useTenant } from "@/components/TenantProvider";

// Sign-in and sign-up screens for the playground replica. There is no
// backend behind them: sign-in checks the seeded demo account in the
// browser (with the platform's 5-attempt, 30-second lock rule), and
// sign-up creates a local demo workspace you can then switch to.

const INDUSTRIES = [
  "Retail",
  "Restaurant or cafe",
  "Clinic or healthcare",
  "Fitness or salon",
  "Real estate",
  "Education",
  "Other services",
];

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:ring-2 focus:ring-nexora-100 focus:outline-none";
const labelClass = "block text-sm font-medium text-slate-700";
const errorClass = "mt-1.5 text-sm text-red-600";

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
      {hidden && <path d="m3 3 18 18" />}
    </svg>
  );
}

function PasswordField({
  id,
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`${inputClass} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition-colors hover:text-slate-600"
      >
        <EyeIcon hidden={visible} />
      </button>
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const { signIn } = useTenant();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockLeft, setLockLeft] = useState(0);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (lockLeft <= 0) return;
    const timer = window.setInterval(
      () => setLockLeft((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockLeft > 0]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (lockLeft > 0) return;
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    const user = checkDemoCredentials(email, password);
    if (!user) {
      const attempts = failedAttempts + 1;
      setFailedAttempts(attempts);
      if (attempts >= MAX_FAILED_ATTEMPTS) {
        setLockLeft(LOCK_SECONDS);
        setFailedAttempts(0);
        setError(
          `Too many failed attempts. Sign-in is locked for ${LOCK_SECONDS} seconds, the same rule the real platform uses.`,
        );
      } else {
        setError(
          `That email and password do not match the demo account. ${MAX_FAILED_ATTEMPTS - attempts} attempt${MAX_FAILED_ATTEMPTS - attempts === 1 ? "" : "s"} left before a ${LOCK_SECONDS}-second lock.`,
        );
      }
      return;
    }
    setError(null);
    signIn(user);
    router.push("/dashboard/");
  }

  function fillDemoAccount() {
    setEmail(DEMO_ACCOUNT.email);
    setPassword(DEMO_ACCOUNT.password);
    setError(null);
    setResetSent(false);
  }

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className={labelClass}>
            Work email
          </label>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="you@yourbusiness.com"
            className={`${inputClass} mt-1.5`}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className={labelClass}>
              Password
            </label>
            <button
              type="button"
              onClick={() => {
                setResetSent(isValidEmail(email));
                setError(
                  isValidEmail(email)
                    ? null
                    : "Enter your email first, then choose Forgot password.",
                );
              }}
              className="text-sm font-medium text-nexora-700 hover:text-nexora-800"
            >
              Forgot password?
            </button>
          </div>
          <div className="mt-1.5">
            <PasswordField
              id="login-password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              placeholder="Your password"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}
        {resetSent && (
          <p className="rounded-lg bg-nexora-50 px-3.5 py-2.5 text-sm text-nexora-800">
            In the real platform a reset link would now be on its way to{" "}
            {email.trim()}. This demo sends no email — use the demo account
            below instead.
          </p>
        )}

        <button
          type="submit"
          disabled={lockLeft > 0}
          className="w-full rounded-lg bg-nexora-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {lockLeft > 0 ? `Locked — try again in ${lockLeft}s` : "Sign in"}
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-nexora-200 bg-nexora-50 p-4">
        <p className="text-sm font-semibold text-nexora-900">Demo account</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          This replica has no backend, so sign in with the seeded demo
          account:{" "}
          <span className="font-mono text-[13px] text-slate-800">
            {DEMO_ACCOUNT.email}
          </span>{" "}
          /{" "}
          <span className="font-mono text-[13px] text-slate-800">
            {DEMO_ACCOUNT.password}
          </span>
          . Nothing you type leaves your browser.
        </p>
        <button
          type="button"
          onClick={fillDemoAccount}
          className="mt-3 rounded-lg border border-nexora-300 bg-white px-4 py-2 text-sm font-semibold text-nexora-800 transition-colors hover:bg-nexora-100"
        >
          Fill in the demo account
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-slate-600">
        New to Nexora?{" "}
        <Link
          href="/signup/"
          className="font-semibold text-nexora-700 hover:text-nexora-800"
        >
          Create a workspace
        </Link>
      </p>
    </div>
  );
}

export function SignupForm() {
  const router = useRouter();
  const { createTenant, signIn } = useTenant();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [business, setBusiness] = useState("");
  const [industry, setIndustry] = useState(INDUSTRIES[0]);
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your name.";
    if (!isValidEmail(email))
      nextErrors.email = "Enter a valid work email address.";
    if (business.trim().length < 2)
      nextErrors.business = "Enter your business name — it becomes your workspace.";
    if (!isStrongEnough(password))
      nextErrors.password = "Your password does not meet the rules below yet.";
    if (!agreed)
      nextErrors.agreed = "Please agree before creating the workspace.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    createTenant(business, industry);
    signIn({ name: name.trim(), email: email.trim().toLowerCase() });
    router.push("/dashboard/");
  }

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="signup-name" className={labelClass}>
            Your name
          </label>
          <input
            id="signup-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            placeholder="e.g. Husnain Sattar"
            className={`${inputClass} mt-1.5`}
          />
          {errors.name && <p className={errorClass}>{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="signup-email" className={labelClass}>
            Work email
          </label>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="you@yourbusiness.com"
            className={`${inputClass} mt-1.5`}
          />
          {errors.email && <p className={errorClass}>{errors.email}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-business" className={labelClass}>
              Business name
            </label>
            <input
              id="signup-business"
              type="text"
              value={business}
              onChange={(event) => setBusiness(event.target.value)}
              autoComplete="organization"
              placeholder="e.g. Cedar & Co. Furniture"
              className={`${inputClass} mt-1.5`}
            />
            {errors.business && <p className={errorClass}>{errors.business}</p>}
          </div>
          <div>
            <label htmlFor="signup-industry" className={labelClass}>
              Industry
            </label>
            <select
              id="signup-industry"
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
              className={`${inputClass} mt-1.5`}
            >
              {INDUSTRIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="signup-password" className={labelClass}>
            Password
          </label>
          <div className="mt-1.5">
            <PasswordField
              id="signup-password"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              placeholder="Create a password"
            />
          </div>
          <ul className="mt-2 space-y-1">
            {passwordChecks(password).map((check) => (
              <li
                key={check.label}
                className={`flex items-center gap-2 text-sm ${check.ok ? "text-nexora-teal-dark" : "text-slate-500"}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  {check.ok ? (
                    <path d="M20 6 9 17l-5-5" />
                  ) : (
                    <circle cx="12" cy="12" r="9" />
                  )}
                </svg>
                {check.label}
              </li>
            ))}
          </ul>
          {errors.password && <p className={errorClass}>{errors.password}</p>}
        </div>
        <div>
          <label className="flex items-start gap-2.5 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-nexora-700"
            />
            <span>
              I agree to the terms of service and understand this playground
              workspace is a demo stored only in my browser.
            </span>
          </label>
          {errors.agreed && <p className={errorClass}>{errors.agreed}</p>}
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-nexora-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
        >
          Create workspace
        </button>
        <p className="text-center text-sm text-slate-500">
          Your workspace starts on the Starter plan with the Knowledge agent
          switched on. You can switch between workspaces from the platform
          sidebar.
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have a workspace?{" "}
        <Link
          href="/login/"
          className="font-semibold text-nexora-700 hover:text-nexora-800"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
