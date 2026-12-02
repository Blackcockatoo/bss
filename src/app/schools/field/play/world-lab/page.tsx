import { WorldLab } from "@/components/living-math/WorldLab";
import { FIELD_MATH_LAB_PATH } from "@/lib/childSafeBaseline";
import { enforceChildSafeServerRoute } from "@/lib/childSafeRoute.server";

export const metadata = { title: "Mathematical World Lab" };

export default function FieldMathematicalWorldLab() {
  enforceChildSafeServerRoute(FIELD_MATH_LAB_PATH, "field");
  return <WorldLab initial="garden" source={{ mode: "classroom" }} />;
}
