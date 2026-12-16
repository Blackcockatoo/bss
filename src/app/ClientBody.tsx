"use client";

import { isFieldStudentPath, isTeacherWorkspace } from "@/lib/productSurfaces";
import dynamic from "next/dynamic";

import { DocumentLang } from "@/components/DocumentLang";
import { homeLocaleForPath, LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useAppCopy } from "@/lib/appCopy";
import LegalNotice from "@/components/LegalNotice";
import Link from "next/link";

const PetRegistryBootstrap = dynamic(
  () =>
    import("@/components/PetRegistryBootstrap").then((mod) => mod.PetRegistryBootstrap),
  { ssr: false },
);
const JourneyProgressStrip = dynamic(
  () =>
    import("@/components/JourneyProgressStrip").then((mod) => mod.JourneyProgressStrip),
  { ssr: false },
);
const QuickNav = dynamic(
  () => import("@/components/QuickNav").then((mod) => mod.QuickNav),
  { ssr: false },
);
const WardrobeUnlockCeremony = dynamic(
  () =>
    import("@/components/wardrobe/WardrobeUnlockCeremony").then(
      (mod) => mod.WardrobeUnlockCeremony,
    ),
  { ssr: false },
);
const AchievementToast = dynamic(
  () =>
    import("@/components/achievements/AchievementToast").then(
      (mod) => mod.AchievementToast,
    ),
  { ssr: false },
);
const AchievementUnlockWatcher = dynamic(
  () =>
    import("@/components/achievements/AchievementUnlockWatcher").then(
      (mod) => mod.AchievementUnlockWatcher,
    ),
  { ssr: false },
);
const WardrobeProgressBridge = dynamic(
  () =>
    import("@/lib/wardrobe/WardrobeProgressBridge").then(
      (mod) => mod.WardrobeProgressBridge,
    ),
  { ssr: false },
);
import {
  FIELD_MODE_COOKIE_VALUE,
  FIELD_MODE_HOME_PATH,
  FIELD_MODE_UI_COOKIE,
  getChildSafeFallbackPathname,
  isChildSafeAllowedPathname,
  isFieldModePathname,
  isPathnameAllowedByPolicy,
} from "@/lib/childSafeBaseline";
import {
  ENABLE_CHILD_SAFE_BASELINE,
  IS_SCHOOLS_PROFILE,
} from "@/lib/env/features";
import { useIdentityProfileStore } from "@/lib/identity/profile";
import { MIRROR_WORLD } from "@/lib/metapetFeatures";
import { normalizePetForm, PET_FORM_STORAGE_KEY } from "@/lib/petForms";
import { SCHOOLS_LOCAL_DATA_RETENTION_DAYS } from "@/lib/schools/storage";
import { useStore } from "@/lib/store";
import { SYMBIOSIS_LAB, SYMBIOSIS_PATH } from "@/lib/symbiosis/surface";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export default function ClientBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === SYMBIOSIS_PATH || pathname === SYMBIOSIS_LAB) return children;
  return <AppShell>{children}</AppShell>;
}

function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const mirrorWorld = pathname === MIRROR_WORLD;
  const expressionStudio = pathname === "/expressions";
  const teacherWorkspace = isTeacherWorkspace(pathname ?? "/");
  const refreshIdentityProfile = useIdentityProfileStore(
    (state) => state.refreshProfile,
  );
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const isSchoolPath = useMemo(
    () =>
      !!pathname &&
      (pathname === "/school-game" ||
        pathname === "/schools" ||
        pathname.startsWith("/schools/")),
    [pathname],
  );
  const isFieldPath = !!pathname && isFieldModePathname(pathname);
  const [fieldUiActive, setFieldUiActive] = useState<boolean | null>(
    isFieldPath ? true : null,
  );
  const fieldSurfaceActive =
    isFieldPath ||
    (fieldUiActive === true &&
      isPathnameAllowedByPolicy(pathname ?? "/", "field"));
  const fieldUiResolved = isFieldPath || fieldUiActive !== null;
  const shellCopy = useAppCopy().shell;
  const effectiveSchoolsMode =
    IS_SCHOOLS_PROFILE || isSchoolPath || fieldSurfaceActive;
  // Same scope as DocumentLang: wherever translated copy can appear, the way back is on screen.
  const showLanguageSwitcher = !effectiveSchoolsMode;
  const childSafeBlocked = useMemo(
    () =>
      (ENABLE_CHILD_SAFE_BASELINE || IS_SCHOOLS_PROFILE) &&
      !isChildSafeAllowedPathname(pathname ?? "/"),
    [pathname],
  );

  useEffect(() => {
    document.body.classList.add("antialiased");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const host = window.location.hostname.toLowerCase();
    const onSchoolHost =
      host === "metapet.school" || host === "www.metapet.school";
    if (isFieldPath || onSchoolHost || isSchoolPath) {
      root.lang = "en-AU";
    }
    if (isFieldPath) {
      root.classList.remove("dark");
      root.classList.add("schools-theme");
    }
  }, [isFieldPath, isSchoolPath, pathname]);

  useEffect(() => {
    if (isFieldPath) {
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const active = document.cookie
        .split(/;\s*/)
        .some(
          (cookie) =>
            cookie === `${FIELD_MODE_UI_COOKIE}=${FIELD_MODE_COOKIE_VALUE}`,
        );
      setFieldUiActive(active);
    });
    return () => {
      cancelled = true;
    };
  }, [isFieldPath, pathname]);

  // Remember the chosen visual form across reloads so returning from the
  // Body Forge (or any session) never silently reverts the renderer.
  // Restored after hydration to keep server markup deterministic.
  useEffect(() => {
    if (!fieldUiResolved || effectiveSchoolsMode || expressionStudio || mirrorWorld) return;
    try {
      const stored = window.localStorage.getItem(PET_FORM_STORAGE_KEY);
      if (stored) {
        useStore.getState().setPetType(normalizePetForm(stored));
      }
    } catch {
      // Storage may be unavailable (private mode); form simply defaults.
    }
    return useStore.subscribe((state, previous) => {
      if (state.petType === previous.petType) return;
      try {
        window.localStorage.setItem(PET_FORM_STORAGE_KEY, state.petType);
      } catch {
        // Non-fatal: the session keeps working without the preference.
      }
    });
  }, [effectiveSchoolsMode, fieldUiResolved, expressionStudio, mirrorWorld]);

  useEffect(() => {
    if (!fieldUiResolved || effectiveSchoolsMode || expressionStudio || mirrorWorld) return;
    refreshIdentityProfile();
  }, [effectiveSchoolsMode, fieldUiResolved, expressionStudio, mirrorWorld, refreshIdentityProfile]);

  useEffect(() => {
    if (!childSafeBlocked || !pathname) {
      return;
    }

    router.replace(getChildSafeFallbackPathname(pathname));
  }, [childSafeBlocked, pathname, router]);

  useEffect(() => {
    if (
      mirrorWorld ||
      typeof window === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    const registerServiceWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          updateViaCache: "none",
        });
        if (navigator.onLine) {
          await registration.update();
        }
      } catch (error) {
        console.error("Service worker registration failed", error);
      }
    };

    registerServiceWorker();
  }, [isFieldPath, mirrorWorld]);

  if (childSafeBlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-center text-foreground">
        <div className="max-w-md space-y-3">
          <p className="text-sm font-semibold text-primary">
            MetaPet School is active.
          </p>
          <p className="text-sm text-muted-foreground">
            This route is outside the school-safe deployment and is redirecting
            to the classroom surface.
          </p>
        </div>
      </div>
    );
  }

  if (mirrorWorld) return children;

  return (
    <div
      className={`antialiased flex min-h-screen flex-col ${
        (fieldSurfaceActive || teacherWorkspace)
          ? "pb-0"
          : "pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:pb-[calc(6rem+env(safe-area-inset-bottom))]"
      }`}
    >
      {!effectiveSchoolsMode && <DocumentLang />}
      <div className={`app-shell-header sticky top-0 z-40 border-b px-3 py-2 backdrop-blur sm:px-4 sm:py-3 ${effectiveSchoolsMode ? "border-border bg-background/95" : "border-slate-800 bg-slate-950/90"}`}>
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className={`text-sm ${effectiveSchoolsMode ? "text-foreground font-medium" : "text-zinc-200"}`}>
            {fieldSurfaceActive
              ? isFieldStudentPath(pathname ?? "/") ? "MetaPet" : "MetaPet School"
              : effectiveSchoolsMode
                ? "MetaPet School"
                : "Meta-Pet"}
          </div>
          <button
            type="button"
            onClick={() => setPrivacyOpen((current) => !current)}
            className={`ml-auto min-h-9 rounded-full border px-3 py-1 text-xs transition-colors ${effectiveSchoolsMode ? "border-emerald-600/30 bg-emerald-50 text-emerald-700 hover:border-emerald-600/50 hover:bg-emerald-100" : "border-emerald-400/25 bg-emerald-500/10 text-emerald-200 hover:border-emerald-300/45 hover:bg-emerald-500/15"}`}
            aria-expanded={privacyOpen}
          >
            {effectiveSchoolsMode ? "Privacy & local saves" : shellCopy.privacy}
          </button>
          {showLanguageSwitcher ? (
            <LanguageSwitcher current={homeLocaleForPath(pathname)} />
          ) : null}
        </div>
        {privacyOpen && (
          <div className={`mx-auto mt-3 w-full max-w-6xl rounded-2xl border p-3 text-xs leading-5 sm:leading-6 ${effectiveSchoolsMode ? "border-border bg-card text-muted-foreground" : "border-slate-800 bg-slate-900/60 text-zinc-300"}`}>
            {effectiveSchoolsMode || teacherWorkspace ? <>Default school use is local-first, alias-based, and teacher-led.
            Student accounts, public sharing, and retention-style mechanics stay
            out of the school deployment. Classroom records remain on this
            device unless a teacher deliberately exports evidence. Classroom
            data in this browser is cleared on the next school-route load after{" "}
            {SCHOOLS_LOCAL_DATA_RETENTION_DAYS} days without use.</> : <>Your pet and saved progress stay in this browser. Use the same device and browser to return to your companion. Clearing browser data can remove local saves.</>}
          </div>
        )}
        {!effectiveSchoolsMode && !teacherWorkspace && <JourneyProgressStrip />}
        {fieldSurfaceActive && !isFieldPath ? (
          <div className="mx-auto mt-3 flex w-full max-w-6xl items-center justify-between gap-3 rounded-xl border border-emerald-700/20 bg-emerald-50 px-3 py-2 text-xs text-emerald-950">
            <span>Approved classroom information</span>
            <a
              href={FIELD_MODE_HOME_PATH}
              className="font-semibold underline underline-offset-2"
            >
              Return to classroom home
            </a>
          </div>
        ) : null}
      </div>

      {!effectiveSchoolsMode && !expressionStudio && fieldUiResolved ? <PetRegistryBootstrap /> : null}
      <div className="flex-1 pb-2">{children}</div>
      {/* Wardrobe progression: the bridge feeds live gameplay into the
          persistent progress record; the ceremony surfaces new unlocks. */}
      {!effectiveSchoolsMode && !expressionStudio ? (
        <>
          <WardrobeProgressBridge />
          <WardrobeUnlockCeremony />
          <AchievementUnlockWatcher />
        </>
      ) : null}
      {/* Achievement unlocks: a still, polite toast. Consumer surfaces only;
          school and Field Mode surfaces never mount it. */}
      {!effectiveSchoolsMode ? <AchievementToast /> : null}
      <footer className="app-shell-footer px-4 pb-24 pt-4 text-center sm:pb-6">
        {(effectiveSchoolsMode || teacherWorkspace) && !fieldSurfaceActive ? (
          <a
            href="mailto:bluesssnakestudio@gmail.com?subject=MetaPet%20School%20enquiry"
            className="mb-4 inline-block text-xs text-slate-600 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-300"
          >
            School enquiry
          </a>
        ) : null}
        <nav
          aria-label="Legal"
          className="mb-2 flex items-center justify-center gap-4 text-xs text-slate-600 dark:text-slate-400"
        >
          <Link href="/legal/privacy" className="underline hover:text-slate-900 dark:hover:text-slate-300">
            Privacy
          </Link>
          <Link href="/legal/terms" className="underline hover:text-slate-900 dark:hover:text-slate-300">
            Terms
          </Link>
        </nav>
        <LegalNotice schoolsMode={effectiveSchoolsMode} />
      </footer>
      {!fieldSurfaceActive && !teacherWorkspace && fieldUiResolved ? <QuickNav /> : null}
    </div>
  );
}
