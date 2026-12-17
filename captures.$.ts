import { createFileRoute } from "@tanstack/react-router";

// Serves captured animal photos (public by design: the whole village sees warnings).
export const Route = createFileRoute("/api/public/captures/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[0-9a-f-]{36}\/\d+\.jpg$/.test(path)) return new Response("Not found", { status: 404 });
        const { createPublicClient } = await import("@/lib/wildguard.server");
        const supabase = createPublicClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!);
        const { data, error } = await supabase.storage.from("captures").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, immutable" },
        });
      },
    },
  },
});
