import { llmsTxt } from "../_shared/agentContent";

// /llms.txt : résumé du site pour les agents IA (généré au build)
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
