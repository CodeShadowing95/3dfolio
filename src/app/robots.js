import { SITE_URL } from "./_shared/metadata";

// Consignes pour les robots d'indexation (généré au build : /robots.txt)
// Content-Signal (https://contentsignals.org) : le contenu peut servir à la recherche
// et aux réponses des assistants IA, mais pas à l'entraînement de modèles.
export const dynamic = "force-static";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/formation/"],
      other: { "Content-Signal": "search=yes, ai-input=yes, ai-train=no" },
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
