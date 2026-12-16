import { portfolioMarkdown } from "../_shared/agentContent";

// /index.md : le portfolio en Markdown pour les agents IA (généré au build).
// public/.htaccess le sert aussi sur / quand un agent demande « Accept: text/markdown ».
export const dynamic = "force-static";

export function GET() {
  return new Response(portfolioMarkdown("fr"), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
