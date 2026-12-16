import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetail } from "@/features/projects/ProjectDetail";
import { getProject, isPublicCaseStudy, projects } from "@/features/projects/registry";
import { portfolioMetadata } from "@/lib/portfolio-seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.filter(({ slug }) => isPublicCaseStudy(slug)).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = isPublicCaseStudy(slug) ? getProject(slug) : undefined;
  if (!project) return { robots: { index: false, follow: false } };

  return portfolioMetadata("en", { kind: "case", slug }, {
    title: project.title + " | The Cesar Times",
    description: project.summary.en,
    image: project.poster?.src,
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!isPublicCaseStudy(slug)) notFound();
  return <ProjectDetail slug={slug} locale="en" />;
}
