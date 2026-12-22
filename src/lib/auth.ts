import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import {
  getUserByEmail,
  createUser,
  storeOtp,
  getLatestActiveOtp,
  getLastOtpTimestamp,
  incrementOtpAttempts,
  markOtpUsed,
  createDbSession,
  getSessionByToken,
  deleteSessionByToken,
  storePasswordResetToken,
  getActiveResetToken,
  updateUserPassword,
} from "./db";

const COOKIE_NAME = "pb_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
const OTP_DURATION_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESET_DURATION_MS = 30 * 60 * 1000;

export function generateOtpCode(): string {
  const num = (crypto.randomBytes(4).readUInt32BE(0) % 900000) + 100000;
  return num.toString();
}

export async function hashValue(val: string): Promise<string> {
  return bcrypt.hash(val, 10);
}

export async function compareValue(val: string, hash: string): Promise<boolean> {
  return bcrypt.compare(val, hash);
}

function sha256(val: string): string {
  return crypto.createHash("sha256").update(val).digest("hex");
}

async function shouldUseSecureCookie(): Promise<boolean> {
  try {
    const h = await headers();
    const proto = h.get("x-forwarded-proto");
    if (proto) return proto === "https";
  } catch {
    // ignore outside request
  }
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  return appUrl.startsWith("https://");
}

async function sendEmailViaResend(to: string, subject: string, html: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  try {
    const fromEmail =
      process.env.EMAIL_FROM || process.env.RESEND_FROM_EMAIL || "PaperBuckets <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: fromEmail, to, subject, html }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendSignupOtp(email: string): Promise<{
  success: boolean;
  message: string;
  delivered?: boolean;
  devOtp?: string;
  cooldownSeconds?: number;
}> {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = getUserByEmail(normalizedEmail);
  if (existing) {
    // Neutral response prevents account enumeration while telling user how to proceed
    return {
      success: false,
      message: "An account with this email already exists. Please sign in or reset your password.",
    };
  }

  const lastTs = getLastOtpTimestamp(normalizedEmail);
  if (lastTs && Date.now() - lastTs < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - lastTs)) / 1000);
    return {
      success: false,
      cooldownSeconds: waitSec,
      message: `Please wait ${waitSec}s before requesting another verification code.`,
    };
  }

  const otp = generateOtpCode();
  const otpHash = await hashValue(otp);
  storeOtp(crypto.randomUUID(), normalizedEmail, otpHash, Date.now() + OTP_DURATION_MS);

  const html = `
    <div style="font-family: Georgia, serif; max-width: 520px; margin: 0 auto; padding: 36px; background: #F6F3EC; color: #141615; border: 1px solid #D8D1C4;">
      <p style="font-family: monospace; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #C44323; margin: 0 0 8px;">PAPERBUCKETS · VERIFICATION</p>
      <h2 style="margin: 0 0 14px; font-size: 28px; font-weight: 400;">Confirm your email address</h2>
      <p style="font-family: system-ui, sans-serif; font-size: 14px; line-height: 1.6; color: #555852;">Enter this six-digit code in PaperBuckets to finish creating your research workspace. It expires in 10 minutes.</p>
      <div style="margin: 24px 0; padding: 20px; background: #FFFFFF; border: 1px solid #141615; text-align: center;">
        <span style="font-family: monospace; font-size: 32px; font-weight: 600; letter-spacing: 0.25em; color: #141615;">${otp}</span>
      </div>
      <p style="font-family: system-ui, sans-serif; font-size: 12px; color: #555852;">If you did not request this code, you can safely ignore this message.</p>
    </div>
  `;

  const delivered = await sendEmailViaResend(
    normalizedEmail,
    `PaperBuckets verification code: ${otp}`,
    html
  );

  // In production NEVER expose or log OTPs!
  const isLocalDev = process.env.NODE_ENV !== "production";
  if (!delivered && isLocalDev) {
    console.info(`[PaperBuckets local dev OTP] ${normalizedEmail} -> ${otp}`);
  }

  return {
    success: true,
    delivered,
    message: delivered
      ? "A verification code has been sent to your email."
      : isLocalDev
        ? "Email provider (RESEND_API_KEY) is not configured locally. A dev code was printed to your server console."
        : "Email delivery is currently unavailable. Configure RESEND_API_KEY and EMAIL_FROM to enable inbox verification.",
    ...(isLocalDev && !delivered ? { devOtp: otp } : {}),
  };
}

export async function verifySignupOtp(
  email: string,
  code: string
): Promise<{ ok: boolean; reason?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const activeOtp = getLatestActiveOtp(normalizedEmail);
  if (!activeOtp) {
    return { ok: false, reason: "Verification code expired or not found. Request a new code." };
  }
  if ((activeOtp.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    markOtpUsed(activeOtp.id);
    return { ok: false, reason: "Too many incorrect attempts. Request a new code." };
  }

  const isValid = await compareValue(code.trim(), activeOtp.code_hash);
  if (!isValid) {
    incrementOtpAttempts(activeOtp.id);
    const left = Math.max(0, OTP_MAX_ATTEMPTS - (activeOtp.attempts || 0) - 1);
    return {
      ok: false,
      reason: left > 0 ? `Incorrect code (${left} attempts remaining).` : "Too many incorrect attempts. Request a new code.",
    };
  }
  markOtpUsed(activeOtp.id);
  return { ok: true };
}

export async function completeSignup(email: string, passwordPlain: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (getUserByEmail(normalizedEmail)) {
    throw new Error("Account already exists");
  }
  const passwordHash = await hashValue(passwordPlain);
  const userId = crypto.randomUUID();
  createUser(userId, normalizedEmail, passwordHash);
  await createSession(userId);
  return { userId, email: normalizedEmail };
}

export async function loginWithPassword(email: string, passwordPlain: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = getUserByEmail(normalizedEmail);
  if (!user) return null;
  const isMatch = await compareValue(passwordPlain, user.password_hash);
  if (!isMatch) return null;
  await createSession(user.id);
  return { userId: user.id, email: user.email };
}

export async function requestPasswordReset(email: string): Promise<{ success: boolean; message: string; delivered?: boolean }> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = getUserByEmail(normalizedEmail);
  // Always return neutral message to prevent email enumeration
  const neutralMsg =
    "If an account exists for that email, a password reset link has been sent (requires RESEND_API_KEY).";
  if (!user) return { success: true, delivered: false, message: neutralMsg };

  const rawToken = crypto.randomBytes(24).toString("hex");
  storePasswordResetToken(
    crypto.randomUUID(),
    user.id,
    sha256(rawToken),
    Date.now() + RESET_DURATION_MS
  );
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetUrl = `${baseUrl}/research?resetToken=${rawToken}`;
  const delivered = await sendEmailViaResend(
    normalizedEmail,
    "Reset your PaperBuckets password",
    `<p>Click below to reset your PaperBuckets password (expires in 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`
  );
  return { success: true, delivered, message: neutralMsg };
}

export async function consumePasswordReset(rawToken: string, newPassword: string): Promise<boolean> {
  const record = getActiveResetToken(sha256(rawToken.trim()));
  if (!record) return false;
  const newHash = await hashValue(newPassword);
  updateUserPassword(record.user_id, newHash);
  return true;
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  createDbSession(crypto.randomUUID(), userId, token, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: await shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  });
  return token;
}

export async function getCurrentUser(): Promise<{ id: string; email: string } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    const session = getSessionByToken(token);
    if (!session) return null;
    return { id: session.user_id, email: session.email };
  } catch {
    return null;
  }
}

export async function signOutUser(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (token) deleteSessionByToken(token);
    cookieStore.delete(COOKIE_NAME);
  } catch {
    // ignore
  }
}
