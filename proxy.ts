import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/token";

// First gate: nothing except the unlock page is served without a valid session.
// Every data read and Server Action checks the session again on its own.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const unlocked = verifyToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/unlock") {
    return unlocked
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.next();
  }
  if (!unlocked) {
    return NextResponse.redirect(new URL("/unlock", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
