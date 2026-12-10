import { ProjectsArchivePage } from "@/features/projects/archive";
import { archiveMetadata, portfolioMetadata } from "@/lib/portfolio-seo";

export const metadata = portfolioMetadata("en", { kind: "archive" }, archiveMetadata.en);

export default function ProjectsPage() {
  return <ProjectsArchivePage locale="en" />;
}
