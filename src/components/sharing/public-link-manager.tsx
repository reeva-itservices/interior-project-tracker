"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPublicLink, deactivatePublicLink } from "@/lib/actions/sharing";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Copy, Globe, Loader2, Plus, X } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface PublicLink {
  id: string;
  token: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export function PublicLinkManager({
  projectId,
  publicLinks,
}: {
  projectId: string;
  publicLinks: PublicLink[];
}) {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsCreating(true);

    const formData = new FormData(e.currentTarget);
    formData.set("project_id", projectId);

    const result = await createPublicLink(formData);
    if (result.error) {
      toast.error("Failed to create public link");
      setIsCreating(false);
      return;
    }

    toast.success("Public link created!");
    setIsCreating(false);
    e.currentTarget.reset();
    router.refresh();
  }

  async function handleDeactivate(linkId: string) {
    const result = await deactivatePublicLink(linkId, projectId);
    if (result.error) {
      toast.error("Failed to deactivate link");
      return;
    }
    toast.success("Link deactivated");
    router.refresh();
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/shared/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  }

  const activeLinks = publicLinks.filter((l) => l.is_active);
  const inactiveLinks = publicLinks.filter((l) => !l.is_active);

  return (
    <div className="space-y-4">
      {/* Create new link */}
      <form onSubmit={handleCreate} className="flex items-end gap-3">
        <div className="space-y-2">
          <Label htmlFor="link-expiry">Expires in (days, optional)</Label>
          <Input
            id="link-expiry"
            name="expires_in_days"
            type="number"
            min={1}
            max={365}
            placeholder="30"
            className="w-32"
          />
        </div>
        <Button type="submit" disabled={isCreating} variant="outline">
          {isCreating ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <Plus className="h-4 w-4 mr-2" />
          )}
          Create Link
        </Button>
      </form>

      {/* Active links */}
      {activeLinks.length > 0 && (
        <ul className="space-y-2">
          {activeLinks.map((link) => (
            <li
              key={link.id}
              className="flex items-center gap-2 rounded-md border p-3"
            >
              <Globe className="h-4 w-4 text-green-600 shrink-0" />
              <div className="flex-1 min-w-0">
                <code className="text-xs text-muted-foreground break-all">
                  /shared/{link.token.slice(0, 16)}…
                </code>
                {link.expires_at && (
                  <p className="text-xs text-muted-foreground">
                    Expires {formatDate(link.expires_at)}
                  </p>
                )}
              </div>
              <Badge variant="default" className="shrink-0">
                Active
              </Badge>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => copyLink(link.token)}
              >
                <Copy className="h-4 w-4" />
                <span className="sr-only">Copy link</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                onClick={() => handleDeactivate(link.id)}
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Deactivate link</span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      {/* Inactive links */}
      {inactiveLinks.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            {inactiveLinks.length} deactivated link(s)
          </summary>
          <ul className="mt-2 space-y-1">
            {inactiveLinks.map((link) => (
              <li
                key={link.id}
                className="flex items-center gap-2 text-muted-foreground"
              >
                <Globe className="h-3 w-3" />
                <span className="text-xs">
                  Created {formatDate(link.created_at)}
                </span>
                <Badge variant="outline" className="text-xs">
                  Inactive
                </Badge>
              </li>
            ))}
          </ul>
        </details>
      )}

      {publicLinks.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No public links created yet.
        </p>
      )}
    </div>
  );
}
