/**
 * Custom image loader for Next.js <Image /> component
 * that points to Supabase Storage image transformation API.
 *
 * Usage in next.config.ts is NOT needed when using this loader directly:
 *   <Image loader={supabaseImageLoader} src={path} ... />
 *
 * For private bucket images, use the /api/supabase-image proxy route instead.
 */

export interface SupabaseImageLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

/**
 * Loader for public Supabase Storage images.
 * Uses Supabase's image transformation API for resizing + format conversion.
 */
export function supabaseImageLoader({
  src,
  width,
  quality,
}: SupabaseImageLoaderParams): string {
  // If already a full URL, use Supabase transform
  if (src.startsWith("http")) {
    const url = new URL(src);
    url.searchParams.set("width", width.toString());
    url.searchParams.set("quality", (quality ?? 75).toString());
    url.searchParams.set("format", "webp");
    return url.toString();
  }

  // Build from storage path
  return `${supabaseUrl}/storage/v1/render/image/public/project-files/${src}?width=${width}&quality=${quality ?? 75}&format=webp`;
}

/**
 * Loader for private Supabase Storage images.
 * Proxies through our API route which handles signed URLs.
 */
export function privateImageLoader({
  src,
  width,
  quality,
}: SupabaseImageLoaderParams): string {
  return `/api/supabase-image?path=${encodeURIComponent(src)}&width=${width}&quality=${quality ?? 75}`;
}
