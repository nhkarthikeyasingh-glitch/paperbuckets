import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  getUserByEmail,
  createUser,
  storeOtp,
  getLatestActiveOtp,
  markOtpUsed,
  createDbSession,
  getSessionByToken,
  deleteSessionByToken,
} from "./db";

const COOKIE_NAME = "pb_session";
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const OTP_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export function generateOtpCode(): string {
  // Generate cryptographically secure 6-digit OTP
  const buffer = crypto.randomBytes(4);
  const num = buffer.readUInt32BE(0) % 900000 + 100000;
  return num.toString();
}

export async function hashValue(val: string): Promise<string> {
  return bcrypt.hash(val, 10);
}

export async function compareValue(val: string, hash: string): Promise<boolean> {
  return bcrypt.compare(val, hash);
}

// Request OTP for new signup
export async function sendSignupOtp(email: string): Promise<{ success: boolean; message: string; devOtp?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  
  // Check if user already exists
  const existing = getUserByEmail(normalizedEmail);
  if (existing) {
    return {
      success: false,
      message: "An account with this email already exists. Please sign in instead.",
    };
  }

  const otp = generateOtpCode();
  const otpHash = await hashValue(otp);
  const expiresAt = Date.now() + OTP_DURATION_MS;
  const otpId = crypto.randomUUID();

  storeOtp(otpId, normalizedEmail, otpHash, expiresAt);

  // Attempt to deliver via Resend if key is configured
  let sentViaEmail = false;
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || "PaperBuckets <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: normalizedEmail,
          subject: `Your PaperBuckets Verification Code: ${otp}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px; background: #0f172a; color: #f8fafc; border-radius: 12px; border: 1px solid #334155;">
              <h2 style="margin: 0 0 16px 0; color: #60a5fa; font-size: 24px;">PaperBuckets Verification</h2>
              <p style="color: #94a3b8; font-size: 15px; line-height: 1.5;">Welcome to PaperBuckets! Enter the 6-digit verification code below to verify your email and create your password.</p>
              <div style="margin: 28px 0; padding: 20px; background: #1e293b; border-radius: 8px; text-align: center; border: 1px solid #475569;">
                <span style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #38bdf8; font-family: monospace;">${otp}</span>
              </div>
              <p style="color: #64748b; font-size: 13px;">This code will expire in 10 minutes. If you did not request this, please disregard this email.</p>
            </div>
          `,
        }),
      });
      if (res.ok) {
        sentViaEmail = true;
      }
    } catch (e) {
      console.warn("Failed to send email via Resend, falling back to dev mode:", e);
    }
  }

  // Log OTP for local development and return dev helper if no email key
  console.log(`\n========================================\n[PaperBuckets DEV OTP] Email: ${normalizedEmail} | Code: ${otp}\n========================================\n`);

  return {
    success: true,
    message: sentViaEmail
      ? "Verification code sent to your email!"
      : "Verification code generated! (Dev mode active: see code below)",
    devOtp: process.env.NODE_ENV !== "production" || !resendApiKey ? otp : undefined,
  };
}

// Verify OTP
export async function verifySignupOtp(email: string, code: string): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  const activeOtp = getLatestActiveOtp(normalizedEmail);
  if (!activeOtp) {
    return false;
  }

  const isValid = await compareValue(code.trim(), activeOtp.code_hash);
  if (isValid) {
    markOtpUsed(activeOtp.id);
    return true;
  }
  return false;
}

// Complete Signup
export async function completeSignup(email: string, passwordPlain: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = getUserByEmail(normalizedEmail);
  if (existing) {
    throw new Error("User already exists");
  }

  const passwordHash = await hashValue(passwordPlain);
  const userId = crypto.randomUUID();
  createUser(userId, normalizedEmail, passwordHash);

  // Create session
  const token = await createSession(userId);
  return { userId, email: normalizedEmail, token };
}

// Password Login
export async function loginWithPassword(email: string, passwordPlain: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = getUserByEmail(normalizedEmail);
  if (!user) {
    return null;
  }

  const isMatch = await compareValue(passwordPlain, user.password_hash);
  if (!isMatch) {
    return null;
  }

  const token = await createSession(user.id);
  return { userId: user.id, email: user.email, token };
}

// Create Session & Set Cookie
export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const sessionId = crypto.randomUUID();

  createDbSession(sessionId, userId, token, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });

  return token;
}

// Get Current User from Session Cookie
export async function getCurrentUser(): Promise<{ id: string; email: string } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const session = getSessionByToken(token);
    if (!session) return null;

    return {
      id: session.user_id,
      email: session.email,
    };
  } catch {
    return null;
  }
}

// Sign out
export async function signOutUser(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (token) {
      deleteSessionByToken(token);
    }
    cookieStore.delete(COOKIE_NAME);
  } catch (e) {
    console.error("Signout error:", e);
  }
}
