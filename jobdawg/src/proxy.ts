import { NextResponse } from "next/server";
import { auth } from "@/auth";

/** Protects the private routes */
// next 16 renamed middleware.ts to proxy.ts, runs before a matching page loads
// auth() gives us request.auth which is the session or null
export const proxy = auth((request) => {
  
  // is someone logged in?
  const isAuthenticated = !!request.auth?.user;
  const { pathname, search } = request.nextUrl;

  // logged in users don't need login / signup
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  if (isAuthPage) {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/tracker", request.url));
    } // if
    return NextResponse.next();
  } // if

  // every other matched route is private so send to /login & remember where they were going
  if (!isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(loginUrl);
  } // if

  // logged in so let it through
  return NextResponse.next();
}); // proxy

// only run on these routes
// api routes check auth() themselves so they can return a 401 json
export const config = {
  matcher: ["/tracker/:path*", "/preferences", "/login", "/signup"],
}; // config
