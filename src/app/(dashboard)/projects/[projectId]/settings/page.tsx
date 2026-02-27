import { Suspense } from "react";
import { getProject } from "@/lib/actions/projects";
import { getProjectShares, getPublicLinks } from "@/lib/actions/sharing";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ShareProjectForm } from "@/components/sharing/share-project-form";
import { ShareList } from "@/components/sharing/share-list";
import { PublicLinkManager } from "@/components/sharing/public-link-manager";
import { ProjectEditForm } from "@/components/settings/project-edit-form";
import { ProjectDeleteButton } from "@/components/settings/project-delete-button";

export const metadata = {
  title: "Settings | Interior Project Tracker",
};

function SettingsSkeleton() {
  return (
    <div className="space-y-6 max-w-2xl">
      <Skeleton className="h-8 w-1/4" />
      <Card>
        <CardContent className="pt-6">
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

async function SettingsContent({ projectId }: { projectId: string }) {
  const [project, shares, publicLinks] = await Promise.all([
    getProject(projectId),
    getProjectShares(projectId),
    getPublicLinks(projectId),
  ]);

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage project settings, sharing, and access.
        </p>
      </div>

      {/* Project Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Project Details</CardTitle>
          <CardDescription>Update the basic details of this project.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectEditForm project={project} />
        </CardContent>
      </Card>

      {/* Sharing */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Share Project</CardTitle>
          <CardDescription>
            Give other people access to view or edit this project.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ShareProjectForm projectId={projectId} />
          <ShareList shares={shares ?? []} projectId={projectId} />
        </CardContent>
      </Card>

      {/* Public Links */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Public Links</CardTitle>
          <CardDescription>
            Create shareable links for people without accounts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PublicLinkManager
            projectId={projectId}
            publicLinks={publicLinks ?? []}
          />
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Permanently delete this project and all its data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectDeleteButton projectId={projectId} projectName={project.name} />
        </CardContent>
      </Card>
    </div>
  );
}

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent projectId={projectId} />
    </Suspense>
  );
}
