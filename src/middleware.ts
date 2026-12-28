import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  hasValidAdminSessionEdge,
  sanitizeNextPath,
  verifyCustomerToken,
} from "@/lib/customer-session";

const PROTECTED_PREFIXES = [
  "/gallery",
  "/order-prints",
  "/book",
  "/track",
  "/flipbook",
];

function isProtectedCustomerPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/invite")
  ) {
    return NextResponse.next();
  }

  const customerToken = req.cookies.get(CUSTOMER_SESSION_COOKIE)?.value;
  const session = await verifyCustomerToken(customerToken);

  // If already logged in as customer and opening /login -> redirect inside
  if (pathname === "/login") {
    if (session) {
      const target = sanitizeNextPath(req.nextUrl.searchParams.get("next"));
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  // Lock only customer portal pages (Home, Services, Packages remain public)
  if (isProtectedCustomerPath(pathname) && !session) {
    // Allow logged-in studio admin to preview pages seamlessly
    const adminToken = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    if (await hasValidAdminSessionEdge(adminToken)) {
      return NextResponse.next();
    }

    const loginUrl = new URL("/login", req.url);
    const fullTarget = `${pathname}${search || ""}`;
    loginUrl.searchParams.set("next", fullTarget);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/gallery/:path*",
    "/order-prints/:path*",
    "/book/:path*",
    "/track/:path*",
    "/flipbook/:path*",
  ],
};