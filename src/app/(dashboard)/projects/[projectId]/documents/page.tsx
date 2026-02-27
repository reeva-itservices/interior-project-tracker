import { Suspense } from "react";
import { getDocuments } from "@/lib/actions/documents";
import { getRooms } from "@/lib/actions/rooms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DOC_TYPE_CONFIG } from "@/lib/constants";
import { formatDate, formatFileSize } from "@/lib/utils";
import { FileText, Image, File, Plus } from "lucide-react";
import { DocumentUploadDialog } from "@/components/documents/document-upload-dialog";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Documents | Interior Project Tracker",
};

function DocumentsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="pt-6">
            <Skeleton className="h-12 w-12 mb-2" />
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function getFileIcon(mime?: string | null) {
  if (mime?.startsWith("image/")) return <Image className="h-8 w-8 text-blue-500" />;
  if (mime?.includes("pdf")) return <FileText className="h-8 w-8 text-red-500" />;
  return <File className="h-8 w-8 text-muted-foreground" />;
}

async function DocumentsList({ projectId }: { projectId: string }) {
  const documents = await getDocuments(projectId);

  if (!documents || documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-muted p-6 mb-4">
          <FileText className="h-10 w-10 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">No documents yet</h3>
        <p className="text-muted-foreground mt-1 max-w-sm">
          Upload floor plans, designs, quotations, and more.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {documents.map((doc) => {
        const typeConfig = DOC_TYPE_CONFIG[doc.doc_type as keyof typeof DOC_TYPE_CONFIG];

        return (
          <Card key={doc.id} className="hover:border-primary/30 transition-colors">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                {getFileIcon(doc.mime_type)}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm line-clamp-1">{doc.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {doc.file_name}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">
                      {typeConfig?.label ?? doc.doc_type}
                    </Badge>
                    {doc.rooms && (
                      <Badge variant="secondary" className="text-xs">
                        {(doc.rooms as { name: string }).name}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    {doc.file_size && <span>{formatFileSize(doc.file_size)}</span>}
                    <span>{formatDate(doc.created_at)}</span>
                  </div>
                  {doc.notes && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {doc.notes}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default async function DocumentsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const rooms = await getRooms(projectId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">
            Floor plans, designs, quotations, and project files.
          </p>
        </div>
        <DocumentUploadDialog projectId={projectId} rooms={rooms ?? []}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Upload
          </Button>
        </DocumentUploadDialog>
      </div>

      <Suspense fallback={<DocumentsSkeleton />}>
        <DocumentsList projectId={projectId} />
      </Suspense>
    </div>
  );
}
