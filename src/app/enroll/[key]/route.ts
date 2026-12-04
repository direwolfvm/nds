import { NextResponse, type NextRequest } from "next/server";
import { TERM_COOKIE, limited, safeEqual, termCookieValue, terminalKey } from "@/lib/access";

// Provisioning link. The parent opens it once per family device.
export async function GET(req: NextRequest, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;
  const want = terminalKey();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!want || limited(`enroll:${ip}`, 10, 600_000) || !safeEqual(key, want)) {
    return new NextResponse(null, { status: 404 });
  }
  const res = new NextResponse(null, { status: 303, headers: { Location: "/" } });
  res.cookies.set(TERM_COOKIE, termCookieValue(want), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400,
  });
  return res;
}
