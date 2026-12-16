import { portfolioMarkdown } from "@/app/_shared/agentContent";

// /en/index.md : the portfolio in Markdown for AI agents (built at build time).
// public/.htaccess also serves it on /en/ when an agent asks for "Accept: text/markdown".
export const dynamic = "force-static";

export function GET() {
  return new Response(portfolioMarkdown("en"), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
