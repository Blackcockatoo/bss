"use client";

import {
  ArrowDownToLine,
  ArrowLeft,
  FileText,
  BookOpen,
  Gamepad2,
  Hammer,
  Backpack,
  Home,
  PawPrint,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  CHILD_SAFE_NAV_ROUTES,
  FIELD_MODE_COOKIE_VALUE,
  FIELD_MODE_UI_COOKIE,
  isFieldModePathname,
  isPathnameAllowedByPolicy,
} from "@/lib/childSafeBaseline";
import {
  ENABLE_CHILD_SAFE_BASELINE,
  IS_SCHOOLS_PROFILE,
} from "@/lib/env/features";
import { METAPET_HOME } from "@/lib/metapetFeatures";
import { isTeacherWorkspace } from "@/lib/productSurfaces";
import { appCopyFor, useAppLocale } from "@/lib/appCopy";
import { triggerHaptic } from "@/lib/haptics";
import { useClassroomFocusActive } from "@/lib/teacher-lessons/classroomFocusSignal";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export const CORE_QUICK_NAV_ITEMS = [
  { href: METAPET_HOME, label: "Home", icon: Home },
  { href: "/pet", label: "Pet", icon: PawPrint },
  { href: "/app/activities?tab=games", label: "Play", icon: Gamepad2 },
  { href: "/body-forge", label: "Create", icon: Hammer },
  { href: "/app/passport", label: "Passport", icon: Backpack },
];

export const SCHOOLS_QUICK_NAV_ITEMS = [
  { href: "/schools", label: "Overview", icon: Home },
  { href: "/school-game", label: "Runtime", icon: BookOpen },
  { href: "/legal/privacy", label: "Privacy", icon: FileText },
];

export function QuickNav() {
  const pathname = usePathname();
  const router = useRouter();
  const locale = useAppLocale();
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const isSchoolPath = useMemo(
    () =>
      !!pathname &&
      (pathname === "/school-game" ||
        pathname === "/schools" ||
        pathname.startsWith("/schools/")),
    [pathname],
  );
  const effectiveSchoolsMode = IS_SCHOOLS_PROFILE || isSchoolPath;
  const isFieldPath = !!pathname && isFieldModePathname(pathname);
  const fieldUiCookieActive =
    typeof document !== "undefined" &&
    isPathnameAllowedByPolicy(pathname ?? "/", "field") &&
    document.cookie
      .split(/;\s*/)
      .some(
        (cookie) =>
          cookie === `${FIELD_MODE_UI_COOKIE}=${FIELD_MODE_COOKIE_VALUE}`,
      );

  const handleBack = useCallback(() => {
    triggerHaptic("light");
    if (IS_SCHOOLS_PROFILE) {
      router.push("/schools");
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }, [router]);

  useEffect(() => {
    if (effectiveSchoolsMode) {
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [effectiveSchoolsMode]);

  const showInstall = useMemo(
    () => !effectiveSchoolsMode && installPrompt !== null,
    [effectiveSchoolsMode, installPrompt],
  );
  const visibleNavItems = useMemo(() => {
    if (effectiveSchoolsMode) {
      if (ENABLE_CHILD_SAFE_BASELINE || IS_SCHOOLS_PROFILE) {
        return SCHOOLS_QUICK_NAV_ITEMS.filter((item) =>
          CHILD_SAFE_NAV_ROUTES.has(item.href),
        );
      }
      return SCHOOLS_QUICK_NAV_ITEMS;
    }
    if (ENABLE_CHILD_SAFE_BASELINE) {
      return CORE_QUICK_NAV_ITEMS.filter((item) =>
        CHILD_SAFE_NAV_ROUTES.has(item.href),
      );
    }
    return CORE_QUICK_NAV_ITEMS;
  }, [effectiveSchoolsMode]);

  const handleInstall = useCallback(async () => {
    if (!installPrompt) {
      return;
    }
    triggerHaptic("success");
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const handleNavClick = useCallback(() => {
    triggerHaptic("selection");
  }, []);

  // During Classroom Focus Mode the lesson guide bar is the only persistent
  // bottom control surface. Removing this bar from the DOM entirely means it
  // can neither receive keyboard focus, intercept pointer/touch events, nor
  // occupy layout space over the lesson's Next button.
  const classroomFocusActive = useClassroomFocusActive();
  if (classroomFocusActive || isFieldPath || fieldUiCookieActive || isTeacherWorkspace(pathname ?? "/")) {
    return null;
  }

  return (
    <nav
      aria-label={effectiveSchoolsMode ? "Meta-Pet navigation" : appCopyFor(locale).nav.label}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4"
    >
      <div className="mx-auto max-w-2xl">
        <div className={`pointer-events-auto relative flex items-center justify-between rounded-2xl border px-1.5 py-1.5 backdrop-blur-lg sm:px-2 sm:py-2 ${effectiveSchoolsMode ? "border-border bg-background/95 shadow-lg shadow-black/5" : "border-slate-700/70 bg-slate-950/90 shadow-lg shadow-slate-950/60"}`}>
          {/* Back button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className={`h-11 w-11 rounded-xl touch-manipulation sm:h-12 sm:w-12 ${effectiveSchoolsMode ? "text-muted-foreground hover:bg-secondary hover:text-foreground" : "text-slate-400 hover:bg-slate-800/80 hover:text-white"}`}
            aria-label={effectiveSchoolsMode ? "Go back" : appCopyFor(locale).nav.back}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          {/* Divider */}
          <div className={`h-8 w-px ${effectiveSchoolsMode ? "bg-border" : "bg-slate-700/50"}`} />

          {/* Nav Items */}
          <div className="flex flex-1 items-center justify-around gap-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href.split("?")[0] && !item.href.includes("?");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleNavClick}
                  aria-current={isActive ? "page" : undefined}
                  className="flex"
                >
                  <div
                    className={`
                      flex flex-col items-center justify-center gap-0.5
                      min-w-11 h-11 px-1 rounded-xl
                      transition-all duration-200
                      touch-manipulation
                      sm:min-w-[52px] sm:h-12 sm:px-2
                      ${
                        effectiveSchoolsMode
                          ? isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground active:scale-95"
                          : isActive
                            ? "bg-cyan-500/20 text-cyan-300"
                            : "text-slate-400 hover:bg-slate-800/60 hover:text-white active:scale-95"
                      }
                    `}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5" />
                    <span
                      className={`text-[11px] font-semibold sm:text-xs`}
                    >
                      {effectiveSchoolsMode
                        ? item.label
                        : appCopyFor(locale).nav.items[item.href as keyof ReturnType<typeof appCopyFor>["nav"]["items"]] ?? item.label}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Install button */}
          {showInstall && (
            <>
              <div className="hidden h-8 w-px bg-slate-700/50 min-[370px]:block" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleInstall}
                className="h-11 w-11 rounded-xl text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-300 touch-manipulation max-[369px]:absolute max-[369px]:bottom-full max-[369px]:right-0 max-[369px]:mb-2 max-[369px]:border max-[369px]:border-slate-700 max-[369px]:bg-slate-950 sm:h-12 sm:w-12"
                aria-label={appCopyFor(locale).nav.install}
              >
                <ArrowDownToLine className="h-5 w-5" />
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
