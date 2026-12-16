import { notFound } from "next/navigation";
import { ProjectDetail } from "@/features/projects/ProjectDetail";
import { ProjectDialog } from "@/features/projects/ProjectDialog";
import { isPublicCaseStudy } from "@/features/projects/registry";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isPublicCaseStudy(slug)) notFound();
  return (
    <ProjectDialog label="Close case study">
      <ProjectDetail slug={slug} locale="en" overlay />
    </ProjectDialog>
  );
}
