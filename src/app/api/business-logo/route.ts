import { getAppContext } from "@/lib/auth/context";
import { getStorage } from "@/lib/storage";

const TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

/** Serves the active business's logo to its members. */
export async function GET() {
  const ctx = await getAppContext();
  const key = ctx.business.logoKey;
  if (!key) return new Response(null, { status: 404 });
  try {
    const bytes = await getStorage().get(key);
    const ext = key.split(".").pop() ?? "";
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
