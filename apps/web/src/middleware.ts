import { NextResponse, type NextRequest } from "next/server";

const ROLE_HOME: Record<string, string> = {
  community: "/community",
  buyer: "/buyer",
  verifier: "/verifier",
};
const PROTECTED = ["/community", "/buyer", "/verifier"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("bl_token")?.value;
  const role = req.cookies.get("bl_role")?.value;

  if (PROTECTED.some((p) => pathname.startsWith(p))) {
    if (!token) return NextResponse.redirect(new URL("/login", req.url));
    const home = role ? ROLE_HOME[role] : undefined;
    if (home && !pathname.startsWith(home)) {
      return NextResponse.redirect(new URL(home, req.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/community/:path*", "/buyer/:path*", "/verifier/:path*"],
};
