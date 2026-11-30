import type { CareAppearance } from "@/pet/careAppearance";

const LABELS = {
  lively: "Feeling playful",
  sated: "Full and content",
  hungry: "Hungry",
  cocoon: "Resting in its cocoon",
};

export function PetCareStatus({ appearance }: { appearance: CareAppearance }) {
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
      {appearance !== "steady" && (
        <span className="rounded-full border border-slate-600 bg-slate-950/90 px-3 py-1 text-xs font-semibold text-slate-100">
          {LABELS[appearance]}
        </span>
      )}
    </div>
  );
}

export function PetCareShell({ appearance }: { appearance?: CareAppearance }) {
  if (appearance !== "cocoon") return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
      <div
        data-pet-cocoon=""
        className="relative aspect-[3/4] w-[min(46%,12rem)] rounded-[48%_52%_48%_52%/58%_58%_42%_42%] border border-indigo-200/75 bg-gradient-to-b from-indigo-400/20 via-slate-950/15 to-cyan-400/30 shadow-[0_0_36px_#818cf899,inset_0_0_24px_#67e8f966]"
      >
        <div className="absolute inset-[9%] -rotate-12 rounded-full border border-cyan-200/40 border-l-transparent" />
        <div className="absolute inset-[16%] rotate-12 rounded-full border border-indigo-200/45 border-r-transparent" />
      </div>
    </div>
  );
}

export function careArtStyle(appearance?: CareAppearance) {
  switch (appearance) {
    case "cocoon":
      return "scale-[.78] opacity-55 saturate-75";
    case "sated":
      return "scale-x-110 scale-y-[.94] brightness-110";
    case "lively":
      return "saturate-150 brightness-110";
    case "hungry":
      return "scale-x-95 saturate-50 brightness-90";
    default:
      return "";
  }
}
