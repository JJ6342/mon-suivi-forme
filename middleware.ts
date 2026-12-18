import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, authConfigured, sessionToken } from "./lib/auth";

const PUBLIC = [/^\/login/, /^\/api\/cron\//, /^\/manifest\.webmanifest$/, /^\/icon/, /^\/apple-icon/, /^\/favicon/];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((r) => r.test(pathname))) return NextResponse.next();

  if (!authConfigured()) {
    return new NextResponse("APP_PASSWORD et SESSION_SECRET doivent être définis dans les variables d'environnement.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  const cookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (cookie && cookie === (await sessionToken())) return NextResponse.next();

  if (pathname.startsWith("/api/")) return new NextResponse("Non autorisé", { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
