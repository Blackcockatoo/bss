import { redirect } from "next/navigation";

import { createMathSignature } from "@/lib/moss60/living/core";
import { enforceChildSafeServerRoute } from "@/lib/childSafeRoute.server";

export default function MonkeyInvadersPage() {
  enforceChildSafeServerRoute("/monkey-invaders");

  redirect(`/monkey-invaders.html?wave=${createMathSignature().seed}`);
}
