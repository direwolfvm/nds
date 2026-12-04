import { NextResponse, type NextRequest } from "next/server";
import { TERM_COOKIE, safeEqual, termCookieValue, terminalKey } from "@/lib/access";

const REFUSAL = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>403</title></head>
<body style="font:16px/1.5 'Times New Roman',serif;margin:20px"><h1>403 Terminal not registered</h1>
<p>This address is not registered with the facility directory.</p><hr><p style="color:#666">FACOPS gateway</p></body></html>`;

// Devices without the terminal cookie get a dull refusal and nothing else.
export function proxy(req: NextRequest) {
  const key = terminalKey();
  if (!key) return NextResponse.next();
  const got = req.cookies.get(TERM_COOKIE)?.value ?? "";
  if (got && safeEqual(got, termCookieValue(key))) return NextResponse.next();
  const p = req.nextUrl.pathname;
  if (p.startsWith("/media/") || p.startsWith("/api/")) return new NextResponse(null, { status: 404 });
  return new NextResponse(REFUSAL, { status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export const config = {
  matcher: ["/((?!_next/|enroll/|api/health|api/admin|favicon.ico).*)"],
};
