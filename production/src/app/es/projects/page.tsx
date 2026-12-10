import { ProjectsArchivePage } from "@/features/projects/archive";
import { archiveMetadata, portfolioMetadata } from "@/lib/portfolio-seo";

export const metadata = portfolioMetadata("es", { kind: "archive" }, archiveMetadata.es);

export default function ProjectsPage() {
  return <ProjectsArchivePage locale="es" />;
}
