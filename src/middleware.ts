import { NextResponse, type NextRequest } from "next/server";
import { verifyToken, type AdminSession, type SubmissionSession } from "@/lib/jwt";
import { ADMIN_COOKIE, SUBMISSION_COOKIE } from "@/lib/constants";

// Edge guard for the two protected areas. The real authorization still happens
// in the API routes (which trust only the cookie, never the URL); this layer
// just gives unauthenticated users a clean redirect to the right login page.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const session = await verifyToken<AdminSession>(req.cookies.get(ADMIN_COOKIE)?.value);
    if (session?.role !== "admin") {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
  }

  if (pathname.startsWith("/submission/") && pathname !== "/submission/login") {
    const session = await verifyToken<SubmissionSession>(
      req.cookies.get(SUBMISSION_COOKIE)?.value,
    );
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/submission/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/submission/:path*"],
};
