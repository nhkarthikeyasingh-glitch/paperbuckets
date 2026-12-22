import { NextResponse } from "next/server";
import { sendSignupOtp, verifySignupOtp, completeSignup } from "@/lib/auth";
import { z } from "zod";

const EmailSchema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = EmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const result = await sendSignupOtp(parsed.data.email);
    if (!result.success) {
      return NextResponse.json(
        { error: result.message, cooldownSeconds: result.cooldownSeconds },
        { status: result.cooldownSeconds ? 429 : 400 }
      );
    }

    return NextResponse.json({
      success: true,
      delivered: result.delivered,
      message: result.message,
      ...(result.devOtp ? { devOtp: result.devOtp } : {}),
    });
  } catch (error) {
    console.error("OTP send error:", error);
    return NextResponse.json({ error: "Failed to generate verification code." }, { status: 500 });
  }
}

// Re-export guard so linter stays clean
void verifySignupOtp;
void completeSignup;
