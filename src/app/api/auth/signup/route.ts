import { NextResponse } from "next/server";
import { verifySignupOtp, completeSignup } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, otp, password } = body;

    if (!email || !otp || !password) {
      return NextResponse.json({ error: "Email, verification code, and password are required." }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters long." }, { status: 400 });
    }

    // Verify OTP
    const isValidOtp = await verifySignupOtp(email, otp);
    if (!isValidOtp) {
      return NextResponse.json({ error: "Invalid or expired verification code. Please check and try again." }, { status: 400 });
    }

    // Complete registration & establish session
    const user = await completeSignup(email, password);

    return NextResponse.json({
      success: true,
      message: "Account created successfully!",
      user: {
        id: user.userId,
        email: user.email,
      },
    });
  } catch (error: any) {
    console.error("Signup error:", error);
    return NextResponse.json({ error: error.message || "Failed to create account." }, { status: 500 });
  }
}
