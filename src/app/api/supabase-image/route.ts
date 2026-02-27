import { getSignedUrl } from "@/lib/supabase/storage";
import { NextRequest, NextResponse } from "next/server";

/**
 * Image proxy route for private Supabase Storage files.
 * Used by the privateImageLoader for Next.js <Image />.
 */
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path");

  if (!path) {
    return NextResponse.json({ error: "Missing path" }, { status: 400 });
  }

  const signedUrl = await getSignedUrl(path);

  if (!signedUrl) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  // Redirect to the signed URL — the browser/Next.js image optimizer
  // will follow this redirect to load the actual image.
  return NextResponse.redirect(signedUrl);
}
