import { getProject } from "@/lib/actions/projects";
import { notFound } from "next/navigation";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  // Validate that project exists and user has access
  try {
    await getProject(projectId);
  } catch {
    notFound();
  }

  return <>{children}</>;
}
