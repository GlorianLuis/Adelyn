import { cookies } from "next/headers";
import { COOKIE, isPasscode, passToken } from "@/lib/gate/pass";

export async function POST(request: Request) {
  const { passcode } = await request.json().catch(() => ({}));
  if (typeof passcode !== "string" || !isPasscode(passcode)) {
    await new Promise((done) => setTimeout(done, 800));
    return Response.json({ error: "That passcode isn’t right. Try again." }, { status: 401 });
  }
  (await cookies()).set(COOKIE, passToken(), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
