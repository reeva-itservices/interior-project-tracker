import { Suspense } from "react";
import { getAgencies } from "@/lib/actions/agencies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils/currency";
import { Plus, Building2, Phone, Mail, Wrench } from "lucide-react";
import { AgencyFormDialog } from "@/components/agencies/agency-form-dialog";

export const metadata = {
  title: "Agencies | Interior Project Tracker",
};

function AgenciesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-5 w-3/4" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-1/2 mb-2" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

async function AgenciesList({ projectId }: { projectId: string }) {
  const agencies = await getAgencies(projectId);

  if (!agencies || agencies.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-muted p-6 mb-4">
          <Building2 className="h-10 w-10 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">No agencies yet</h3>
        <p className="text-muted-foreground mt-1 max-w-sm">
          Add contractors, vendors, and service providers.
        </p>
        <AgencyFormDialog projectId={projectId}>
          <Button className="mt-6">
            <Plus className="h-4 w-4 mr-2" />
            Add Agency
          </Button>
        </AgencyFormDialog>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {agencies.map((agency) => {
        const contractCount = (agency.contracts as { count: number }[])?.[0]?.count ?? 0;
        const totalExpenses = (agency.expenses as { amount: number }[])?.reduce(
          (sum: number, e: { amount: number }) => sum + (e.amount ?? 0),
          0
        ) ?? 0;

        return (
          <Card key={agency.id} className="hover:border-primary/30 transition-colors">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{agency.name}</CardTitle>
                {agency.specialty && (
                  <Badge variant="outline" className="shrink-0 text-xs">
                    <Wrench className="h-3 w-3 mr-1" />
                    {agency.specialty}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {agency.contact_person && (
                <p className="text-sm">{agency.contact_person}</p>
              )}
              <div className="space-y-1 text-sm text-muted-foreground">
                {agency.phone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3" />
                    <a href={`tel:${agency.phone}`} className="hover:underline">
                      {agency.phone}
                    </a>
                  </p>
                )}
                {agency.email && (
                  <p className="flex items-center gap-1.5">
                    <Mail className="h-3 w-3" />
                    <a href={`mailto:${agency.email}`} className="hover:underline">
                      {agency.email}
                    </a>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-4 pt-2 text-xs text-muted-foreground border-t">
                <span>{contractCount} contract{contractCount !== 1 ? "s" : ""}</span>
                {totalExpenses > 0 && (
                  <>
                    <span className="text-border">|</span>
                    <span>Total: {formatCurrency(totalExpenses)}</span>
                  </>
                )}
              </div>
              {agency.notes && (
                <p className="text-xs text-muted-foreground line-clamp-2 pt-1">
                  {agency.notes}
                </p>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default async function AgenciesPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agencies</h1>
          <p className="text-muted-foreground">
            Manage contractors, vendors, and service providers.
          </p>
        </div>
        <AgencyFormDialog projectId={projectId}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Agency
          </Button>
        </AgencyFormDialog>
      </div>

      <Suspense fallback={<AgenciesSkeleton />}>
        <AgenciesList projectId={projectId} />
      </Suspense>
    </div>
  );
}
