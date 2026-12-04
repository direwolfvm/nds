import { NextResponse, type NextRequest } from "next/server";
import { limited, parentAuthorized } from "@/lib/access";
import { runOp } from "@/lib/ops";

export const dynamic = "force-dynamic";

// Parent-only operations. Bearer token; everything else is a 404.
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (limited(`admin:${ip}`, 60, 60_000) || !parentAuthorized(req.headers.get("authorization"))) {
    return new NextResponse(null, { status: 404 });
  }
  try {
    const { op, args } = (await req.json()) as { op: string; args?: Record<string, string> };
    return NextResponse.json({ ok: true, result: await runOp(op, args) });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 400 });
  }
}
