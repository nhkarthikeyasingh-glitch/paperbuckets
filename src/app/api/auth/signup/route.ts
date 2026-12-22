import { NextResponse } from "next/server";
import { verifySignupOtp, completeSignup } from "@/lib/auth";
import { z } from "zod";

const SignupSchema = z.object({
  email: z.string().email(),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = SignupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid sign-up input." },
        { status: 400 }
      );
    }

    const check = await verifySignupOtp(parsed.data.email, parsed.data.otp);
    if (!check.ok) {
      return NextResponse.json({ error: check.reason || "Invalid OTP code." }, { status: 400 });
    }

    const user = await completeSignup(parsed.data.email, parsed.data.password);
    return NextResponse.json({
      success: true,
      message: "Account created successfully!",
      user: { id: user.userId, email: user.email },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to create account." }, { status: 500 });
  }
}
