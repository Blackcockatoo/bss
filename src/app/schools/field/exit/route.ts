import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import {
  FIELD_MODE_COOKIE,
  FIELD_MODE_COOKIE_VALUE,
  FIELD_MODE_UI_COOKIE,
  fieldModeCookieOptions,
  fieldModeUiCookieOptions,
} from "@/lib/childSafeBaseline";

export function GET(request: NextRequest) {
  // Always back to the school overview. The older consumer teacher hub is no
  // longer an exit destination from classroom surfaces.
  const response = NextResponse.redirect(new URL("/schools", request.url), 307);
  response.cookies.set(FIELD_MODE_COOKIE, FIELD_MODE_COOKIE_VALUE, {
    ...fieldModeCookieOptions(request.nextUrl.protocol === "https:"),
    maxAge: 0,
  });
  response.cookies.set(FIELD_MODE_UI_COOKIE, FIELD_MODE_COOKIE_VALUE, {
    ...fieldModeUiCookieOptions(request.nextUrl.protocol === "https:"),
    maxAge: 0,
  });
  return response;
}
