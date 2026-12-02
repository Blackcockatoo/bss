import type { Metadata } from "next";

import { enforceChildSafeServerRoute } from "@/lib/childSafeRoute.server";
import { TeacherHub } from "@/components/teacher-lessons";

export const metadata: Metadata = {
  title: "MetaPet Teacher Hub",
  description:
    "A teacher-guided classroom layer over MetaPet: seven ordered lessons you can start in two or three clicks. Local-first, no student accounts.",
};

export default function TeacherHubPage() {
  enforceChildSafeServerRoute("/teachers");
  return <TeacherHub />;
}
