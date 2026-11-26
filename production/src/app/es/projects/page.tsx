import type { Metadata } from "next";
import { ProjectsArchivePage } from "@/features/projects/archive/ProjectsArchivePage";

export const metadata: Metadata = {
  title: "Proyectos | The Cesar Times",
  robots: { index: false, follow: false }, // Temporary mock catalogue; review before publication.
};

export default function ProjectsPage() {
  return <ProjectsArchivePage locale="es" />;
}
