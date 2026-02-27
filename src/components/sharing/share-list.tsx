"use client";

import { useRouter } from "next/navigation";
import { revokeProjectShare } from "@/lib/actions/sharing";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { getInitials } from "@/lib/utils";
import { SHARE_ROLE_LABELS } from "@/lib/constants";

interface Share {
  id: string;
  role: string;
  created_at: string;
  shared_with: {
    id: string;
    full_name: string | null;
    email: string;
    avatar_url: string | null;
  };
}

export function ShareList({ shares, projectId }: { shares: Share[]; projectId: string }) {
  const router = useRouter();

  async function handleRevoke(shareId: string) {
    const result = await revokeProjectShare(shareId, projectId);
    if (result.error) {
      toast.error("Failed to revoke share");
      return;
    }
    toast.success("Share revoked");
    router.refresh();
  }

  if (shares.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No people have access yet.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {shares.map((share) => (
        <li key={share.id} className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs">
              {getInitials(share.shared_with.full_name || share.shared_with.email)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {share.shared_with.full_name || share.shared_with.email}
            </p>
            {share.shared_with.full_name && (
              <p className="text-xs text-muted-foreground truncate">
                {share.shared_with.email}
              </p>
            )}
          </div>
          <Badge variant="outline" className="shrink-0">
            {SHARE_ROLE_LABELS[share.role as keyof typeof SHARE_ROLE_LABELS] || share.role}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
            onClick={() => handleRevoke(share.id)}
          >
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">Revoke access</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
