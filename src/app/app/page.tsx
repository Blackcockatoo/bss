import { isMirrorWorldPreview } from "@/lib/env/mirrorWorld";
import { MetaPetHome } from "./MetaPetHome";

export default function MetaPetHomePage() {
  return <MetaPetHome showMirrorWorld={isMirrorWorldPreview()} />;
}
