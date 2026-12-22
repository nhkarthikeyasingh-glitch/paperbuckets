import { NextResponse } from "next/server";
import { requestPasswordReset, consumePasswordReset } from "@/lib/auth";
import { z } from "zod";

const RequestSchema = z.object({
  action: z.literal("request"),
  email: z.string().email(),
});
const ConfirmSchema = z.object({
  action: z.literal("confirm"),
  token: z.string().min(10),
  password: z.string().min(6),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (body?.action === "request") {
      const parsed = RequestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      }
      const res = await requestPasswordReset(parsed.data.email);
      return NextResponse.json(res);
    }
    if (body?.action === "confirm") {
      const parsed = ConfirmSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid token or password (min 6 chars)." }, { status: 400 });
      }
      const ok = await consumePasswordReset(parsed.data.token, parsed.data.password);
      if (!ok) {
        return NextResponse.json({ error: "Reset token is invalid or expired." }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: "Password updated. You can now sign in." });
    }
    return NextResponse.json({ error: "Unknown reset action." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Password reset request failed." }, { status: 500 });
  }
}
