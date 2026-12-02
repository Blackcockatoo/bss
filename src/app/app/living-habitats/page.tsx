import { CreekHabitat } from "@/components/living-habitats/CreekHabitat";
import { enforceChildSafeServerRoute } from "@/lib/childSafeRoute.server";
import { CREEK_PATH } from "@/lib/moss60/living/habitat";

export const metadata = { title: "Creek Crossing · MetaPet" };

export default function LivingHabitatsPage() {
  enforceChildSafeServerRoute(CREEK_PATH);
  return <CreekHabitat />;
}
