import { BridgeLab } from "@/components/living-habitats/BridgeLab";
import { FIELD_BRIDGE_LAB_PATH } from "@/lib/childSafeBaseline";
import { enforceChildSafeServerRoute } from "@/lib/childSafeRoute.server";

export const metadata = { title: "Bridge Lab" };

export default function FieldBridgeLabPage() {
  enforceChildSafeServerRoute(FIELD_BRIDGE_LAB_PATH, "field");
  return <BridgeLab />;
}
