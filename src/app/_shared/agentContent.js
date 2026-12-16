// Contenu lisible par les agents IA et les moteurs de recherche, généré au build
// à partir des mêmes données que le site (src/constants) :
// - /llms.txt : résumé du site et liens vers les pages clés
// - /index.md et /en/index.md : tout le portfolio en Markdown (bien moins de jetons que le HTML)
// - données structurées JSON-LD (schema.org) de l'accueil et des pages projet
import { education, experiences, keyAchievements, languages, projects, socials } from "@/constants";
import { getTechInfo } from "@/constants/tech";
import { localizeProject } from "@/i18n/localizeProject";
import { localizePath, pick } from "@/i18n/config";
import { SITE_URL } from "./metadata";

export const PERSON_NAME = "Patrick Namegni";
export const CONTACT_EMAIL = "patrick.namegni@gmail.com";
export const SAME_AS = socials.map((social) => social.link);

const abs = (path) => SITE_URL + path;
const page = (frPath, locale) => abs(localizePath(frPath, locale));

const texts = {
  fr: {
    title: "Patrick Namegni, Développeur Full-Stack",
    summary:
      "Développeur full-stack (Java/Spring Boot, Node.js, React, Vue.js), Mastère Expert développement full stack (Ynov, en alternance). Premier poste en 2019. Basé à Strasbourg, mobile partout en France, disponible immédiatement pour un CDI.",
    jobTitle: "Développeur Full-Stack",
    profile: "Profil",
    profileBody: [
      "Développeur full-stack, je viens de terminer mon Mastère Expert développement full stack à Ynov, en alternance. Mon parcours a commencé en 2019 au Cameroun, où j'ai conçu plus de dix applications web métier, avant de poursuivre mes études à Lyon puis à Strasbourg.",
      "",
      "- Polyvalence : du front-end au déploiement, en Java/Spring Boot, Node.js, React ou Vue.js selon le projet.",
      "- Qualité et sécurité acquises en production : CI/CD, mises à jour de dépendances, politiques CSP.",
      "- Résultats mesurables : un build CI divisé par 5 à 6 et -80 % de traitement manuel.",
      "- IA générative appliquée : BatiPilote, mon projet de fin d'études, est un copilote IA pour les artisans du bâtiment.",
      "",
      "Je recherche un CDI dans une équipe où m'investir sur la durée. Basé à Strasbourg, ouvert à toute la France, disponible immédiatement.",
    ],
    achievements: "Réalisations chiffrées",
    projects: "Projets",
    experience: "Expérience",
    education: "Formation",
    languages: "Langues",
    contact: "Contact",
    keyPages: "Pages clés",
    otherVersions: "Autres versions",
    role: "Rôle",
    stack: "Stack",
    results: "Résultats",
    page: "Fiche projet",
    site: "Site",
    caseStudy: "Étude de cas : un build CI divisé par 5 (Hapticmedia)",
    lab: "Labo IA : agents IA (n8n + Claude) auto-hébergés pour une recherche d'emploi, avec validation humaine",
    home: "Accueil (portfolio complet)",
    contactLines: [
      `- E-mail : ${CONTACT_EMAIL}`,
      `- Formulaire : ${page("/", "fr")}#contact`,
    ],
    markdown: "Ce portfolio en Markdown",
    english: "Version anglaise",
    policy:
      "Usage du contenu : indexation et réponses des assistants IA autorisées (search=yes, ai-input=yes) ; entraînement de modèles non autorisé (ai-train=no).",
  },
  en: {
    title: "Patrick Namegni, Full-Stack Developer",
    summary:
      "Full-stack developer (Java/Spring Boot, Node.js, React, Vue.js), Master's degree in Full-Stack Development (Ynov, work-study). First developer role in 2019. Based in Strasbourg, France, open to roles anywhere in France, available now for a permanent position.",
    jobTitle: "Full-Stack Developer",
    profile: "About",
    profileBody: [
      "Full-stack developer, I have just completed my Master's degree in Full-Stack Development at Ynov, as a work-study programme. My career started in 2019 in Cameroon, where I built more than ten business web applications, before continuing my studies in Lyon and then Strasbourg.",
      "",
      "- Versatility: from front-end to deployment, in Java/Spring Boot, Node.js, React or Vue.js depending on the project.",
      "- A quality and security mindset learned in production: CI/CD, dependency updates, CSP policies.",
      "- Measurable results: a CI build 5 to 6 times faster and 80% less manual processing.",
      "- Applied generative AI: BatiPilote, my final-year project, is an AI copilot for construction tradespeople.",
      "",
      "I am looking for a permanent full-time role in a team I can commit to for the long term. Based in Strasbourg, open to all of France, available now.",
    ],
    achievements: "Results in numbers",
    projects: "Projects",
    experience: "Experience",
    education: "Education",
    languages: "Languages",
    contact: "Contact",
    keyPages: "Key pages",
    otherVersions: "Other versions",
    role: "Role",
    stack: "Stack",
    results: "Results",
    page: "Project page",
    site: "Website",
    caseStudy: "Case study: a CI build 5× faster (Hapticmedia)",
    lab: "AI lab: self-hosted AI agents (n8n + Claude) for a job search, with human validation",
    home: "Home (full portfolio)",
    contactLines: [`- Email: ${CONTACT_EMAIL}`, `- Form: ${page("/", "en")}#contact`],
    markdown: "This portfolio in Markdown",
    english: "French version",
    policy:
      "Content use: search indexing and AI assistant answers allowed (search=yes, ai-input=yes); model training not allowed (ai-train=no).",
  },
};

// Nom lisible d'une techno (même table que les badges des fiches projet)
const label = (tag, locale) => pick(getTechInfo(tag).label, locale) || tag.name;

// Tout le portfolio en Markdown, dans une langue
export const portfolioMarkdown = (locale) => {
  const t = texts[locale];
  // Typographie : espace avant les deux-points en français seulement
  const sep = locale === "fr" ? " : " : ": ";
  const lines = [`# ${t.title}`, "", `> ${t.summary}`, ""];

  lines.push(`## ${t.profile}`, "", ...t.profileBody, "");

  lines.push(`## ${t.achievements}`, "");
  keyAchievements.forEach((item) => {
    const value = locale === "en" && item.valueEn ? item.valueEn : item.value;
    lines.push(`- **${value}** ${pick(item.label, locale)}`);
  });
  lines.push("", `${t.caseStudy}${sep}${page("/etude-de-cas/build-ci/", locale)}`, "");

  lines.push(`## ${t.projects}`, "");
  projects.forEach((raw) => {
    const project = localizeProject(raw, locale);
    lines.push(`### ${project.name}`, "");
    const meta = [project.reason, project.period, project.status].filter(Boolean).join(" · ");
    if (meta) lines.push(`*${meta}*`, "");
    lines.push(project.description, "");
    if (project.role) lines.push(`- ${t.role}${sep}${project.role}`);
    if (project.tags?.length) {
      lines.push(`- ${t.stack}${sep}${project.tags.map((tag) => label(tag, locale)).join(", ")}`);
    }
    const results = project.details?.results;
    if (results?.length) {
      lines.push(`- ${t.results}${sep.trimEnd()}`);
      results.forEach((result) => lines.push(`  - ${result}`));
    }
    lines.push(`- ${t.page}${sep}${page(`/project/${project.id}/`, locale)}`);
    if (project.app_link) lines.push(`- ${t.site}${sep}${project.app_link}`);
    lines.push("");
  });

  lines.push(`## ${t.experience}`, "");
  experiences.forEach((job) => {
    lines.push(`### ${pick(job.title, locale)}, ${job.company_name}`, "");
    lines.push(`*${pick(job.date, locale)} · ${pick(job.location, locale)}*`, "");
    if (job.context) lines.push(pick(job.context, locale), "");
    job.points.forEach((point) => lines.push(`- ${pick(point, locale)}`));
    if (job.stack) lines.push(`- ${t.stack}${sep}${job.stack}`);
    lines.push("");
  });

  lines.push(`## ${t.education}`, "");
  education.forEach((item) => {
    const note = item.note ? ` (${pick(item.note, locale)})` : "";
    lines.push(`- ${item.years}${sep}${pick(item.degree, locale)}, ${pick(item.school, locale)}${note}`);
  });
  lines.push("");

  lines.push(`## ${t.languages}`, "");
  languages.forEach((item) => lines.push(`- ${pick(item.name, locale)}${sep}${pick(item.level, locale)}`));
  lines.push("");

  lines.push(`## ${t.contact}`, "", ...t.contactLines, ...SAME_AS.map((url) => `- ${url}`), "");

  lines.push(`## ${t.keyPages}`, "");
  lines.push(`- [${t.caseStudy}](${page("/etude-de-cas/build-ci/", locale)})`);
  lines.push(`- [${t.lab}](${page("/labo-ia/", locale)})`);
  lines.push(`- [${t.english}](${abs(locale === "fr" ? "/en/index.md" : "/index.md")})`);
  lines.push("");

  return lines.join("\n");
};

// /llms.txt : format https://llmstxt.org (titre, résumé, listes de liens)
export const llmsTxt = () => {
  const fr = texts.fr;
  const en = texts.en;
  const lines = [
    `# ${PERSON_NAME}`,
    "",
    `> ${fr.summary}`,
    "",
    `> ${en.summary}`,
    "",
    "Portfolio bilingue : français à la racine (/), anglais sous /en/. Bilingual portfolio: French at /, English under /en/.",
    "",
    fr.policy,
    "",
    "## Markdown",
    "",
    `- [${fr.markdown} (FR)](${abs("/index.md")}): profil, chiffres clés, projets, expériences, formation, contact`,
    `- [This portfolio in Markdown (EN)](${abs("/en/index.md")}): profile, key figures, projects, experience, education, contact`,
    "",
    "## Pages",
    "",
    `- [${fr.home}](${page("/", "fr")})`,
    `- [${en.home}](${page("/", "en")})`,
    `- [${fr.caseStudy}](${page("/etude-de-cas/build-ci/", "fr")})`,
    `- [${en.caseStudy}](${page("/etude-de-cas/build-ci/", "en")})`,
    `- [${fr.lab}](${page("/labo-ia/", "fr")})`,
    `- [${en.lab}](${page("/labo-ia/", "en")})`,
    `- [${fr.contact}](${page("/", "fr")}#contact): ${CONTACT_EMAIL}`,
    "",
    "## Projets / Projects",
    "",
    ...projects.map((raw) => {
      const project = localizeProject(raw, "fr");
      return `- [${project.name}](${page(`/project/${project.id}/`, "fr")}): ${project.description}`;
    }),
    "",
    "## Optional",
    "",
    `- [Sitemap](${abs("/sitemap.xml")})`,
    ...SAME_AS.map((url) => `- [${url.includes("github") ? "GitHub" : "LinkedIn"}](${url})`),
    "",
  ];
  return lines.join("\n");
};

// Personne décrite par le site (schema.org Person), réutilisée sur chaque page
const personNode = (locale) => ({
  "@type": "Person",
  "@id": `${SITE_URL}/#person`,
  name: PERSON_NAME,
  givenName: "Patrick",
  familyName: "Namegni",
  jobTitle: texts[locale].jobTitle,
  description: texts[locale].summary,
  url: page("/", locale),
  email: `mailto:${CONTACT_EMAIL}`,
  sameAs: SAME_AS,
  address: { "@type": "PostalAddress", addressLocality: "Strasbourg", addressCountry: "FR" },
  knowsLanguage: ["fr", "de", "en"],
  knowsAbout: ["Java", "Spring Boot", "Node.js", "React", "Next.js", "Vue.js", "Nuxt", "TypeScript", "CI/CD", "AWS", "Docker", "IA générative"],
  alumniOf: education.map((item) => ({
    "@type": "EducationalOrganization",
    name: pick(item.school, locale).split(",")[0],
  })),
  contactPoint: {
    "@type": "ContactPoint",
    contactType: locale === "fr" ? "recrutement" : "recruiting",
    email: CONTACT_EMAIL,
    url: `${page("/", locale)}#contact`,
    availableLanguage: ["French", "English", "German"],
  },
});

const websiteNode = () => ({
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: PERSON_NAME,
  inLanguage: ["fr", "en"],
  publisher: { "@id": `${SITE_URL}/#person` },
});

// Accueil : page de profil + site + liste des projets
export const homeJsonLd = (locale) => ({
  "@context": "https://schema.org",
  "@graph": [
    personNode(locale),
    websiteNode(),
    {
      "@type": "ProfilePage",
      "@id": `${page("/", locale)}#profile`,
      url: page("/", locale),
      name: texts[locale].title,
      inLanguage: locale,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: { "@id": `${SITE_URL}/#person` },
      hasPart: projects.map((raw) => {
        const project = localizeProject(raw, locale);
        return {
          "@type": "CreativeWork",
          name: project.name,
          url: page(`/project/${project.id}/`, locale),
          description: project.description,
        };
      }),
    },
  ],
});

// Page projet : l'œuvre, son auteur et le fil d'Ariane
export const projectJsonLd = (raw, locale) => {
  const project = localizeProject(raw, locale);
  const url = page(`/project/${project.id}/`, locale);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#project`,
        name: project.name,
        description: project.description,
        url,
        inLanguage: locale,
        image: project.image ? abs(project.image) : undefined,
        creator: { "@id": `${SITE_URL}/#person` },
        keywords: project.tags?.map((tag) => label(tag, locale)).join(", "),
        sameAs: project.app_link || undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: PERSON_NAME, item: page("/", locale) },
          { "@type": "ListItem", position: 2, name: texts[locale].projects, item: `${page("/", locale)}#projets` },
          { "@type": "ListItem", position: 3, name: project.name, item: url },
        ],
      },
      { ...personNode(locale), alumniOf: undefined, contactPoint: undefined, knowsAbout: undefined },
    ],
  };
};
