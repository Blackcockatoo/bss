"use client";

import { cn } from "@/lib/utils";
import { IS_SCHOOLS_PROFILE } from "@/lib/env/features";
import { STUDIO_NAME } from "@/lib/brand";
import { LEGAL_NOTICE_TEXT, getLegalNoticeYear } from "@/lib/legalNotice";

type LegalNoticeProps = {
  className?: string;
  schoolsMode?: boolean;
};

export default function LegalNotice({ className, schoolsMode = false }: LegalNoticeProps) {
  const year = getLegalNoticeYear();

  return (
    <p
      className={cn(
        "text-xs text-slate-500 leading-relaxed dark:text-slate-400",
        className,
      )}
    >
      {IS_SCHOOLS_PROFILE || schoolsMode
        ? `MetaPet School is operated by ${STUDIO_NAME}. © ${year}. ${LEGAL_NOTICE_TEXT}`
        : `© ${year} ${STUDIO_NAME} — ${LEGAL_NOTICE_TEXT}`}
    </p>
  );
}
