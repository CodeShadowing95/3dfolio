"use client";

import { motion } from "framer-motion";
import Link from "next/link";

import { styles } from "../styles";
import useVisitor from "../hooks/useVisitor";
import { useI18n } from "../i18n/I18nProvider";

// Les preuves que je peux mettre en avant, chacune reliée à une page du site
const PROOFS = {
  ci: {
    title: { fr: "Livrer plus vite", en: "Ship faster" },
    text: {
      fr: "Chez Hapticmedia, j'ai ramené le build de mise en ligne de 25-30 min à environ 5 min.",
      en: "At Hapticmedia, I cut the deployment build from 25-30 min to about 5 min.",
    },
    link: { to: "/etude-de-cas/build-ci", label: { fr: "Lire l'étude de cas", en: "Read the case study" } },
  },
  upgrade: {
    title: { fr: "Fiabiliser l'existant", en: "Make existing code reliable" },
    text: {
      fr: "130+ applications mises à niveau (Node.js / npm), chaque mise à jour validée par tests, build et pull request.",
      en: "130+ applications upgraded (Node.js / npm), each upgrade validated by tests, build and pull request.",
    },
    link: { to: "/#expérience", label: { fr: "Voir l'expérience", en: "See the experience" } },
  },
  product: {
    title: { fr: "Porter un produit de bout en bout", en: "Own a product end to end" },
    text: {
      fr: "Merkod : mené seul de l'idée à la mise en production, avec une méthode d'équipe (petites PR relues, CI).",
      en: "Merkod: run alone from idea to production, with a team method (small reviewed PRs, CI).",
    },
    link: { to: "/project/merkod", label: { fr: "Voir Merkod", en: "See Merkod" } },
  },
  client: {
    title: { fr: "Comprendre le besoin métier", en: "Understand the business need" },
    text: {
      fr: "REHOBOTH Nettoyage : seul interlocuteur du dirigeant, du recueil du besoin jusqu'à la recette.",
      en: "REHOBOTH Nettoyage: the owner's single point of contact, from gathering needs to acceptance testing.",
    },
    link: { to: "/project/rehoboth", label: { fr: "Voir la mission", en: "See the mission" } },
  },
  ai: {
    title: { fr: "Intégrer l'IA là où elle sert", en: "Use AI where it helps" },
    text: {
      fr: "BatiPilote : des devis générés à partir d'une dictée vocale et l'analyse de photos de chantier.",
      en: "BatiPilote: quotes generated from voice dictation and analysis of building-site photos.",
    },
    link: { to: "/project/batipilote", label: { fr: "Voir BatiPilote", en: "See BatiPilote" } },
  },
  front: {
    title: { fr: "Soigner l'interface", en: "Craft the interface" },
    text: {
      fr: "Pokécraft (Angular) et ce portfolio (Next.js, 3D en temps réel) : des interfaces travaillées jusque dans le détail.",
      en: "Pokécraft (Angular) and this portfolio (Next.js, real-time 3D): interfaces polished down to the details.",
    },
    link: { to: "/project/pokecraft", label: { fr: "Voir Pokécraft", en: "See Pokécraft" } },
  },
};

// Le poste écrit dans le lien (&poste=…) choisit les trois preuves montrées
const PROFILES = [
  { match: /front|react|angular|vue|\bui\b|int[ée]grat/i, proofs: ["front", "product", "ci"] },
  { match: /\bia\b|\bai\b|llm|machine|data|intelligence/i, proofs: ["ai", "product", "ci"] },
  { match: /devops|cloud|\bsre\b|infra|back|node|java|api|spring/i, proofs: ["ci", "upgrade", "product"] },
];
const DEFAULT_PROOFS = ["ci", "product", "client"];

const ForCompany = () => {
  const visitor = useVisitor();
  const { t, href, pick } = useI18n();
  if (!visitor) return null;

  const f = t.forCompany;
  const proofs = (PROFILES.find((profile) => profile.match.test(visitor.role))?.proofs ?? DEFAULT_PROOFS).map((key) => PROOFS[key]);

  return (
    <section className="max-w-7xl mx-auto px-6 sm:px-12 pt-4 pb-10 sm:pb-14 relative z-10" aria-labelledby="pour-vous">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="rounded-[28px] border border-transparent p-6 sm:p-9 [background:linear-gradient(#0d0a20,#0d0a20)_padding-box,linear-gradient(135deg,#22d3ee,#804dee)_border-box]"
      >
        <p className={styles.sectionSubText}>{f.eyebrow(visitor.company)}</p>
        <h2 id="pour-vous" className="mt-2 text-white font-black text-[clamp(26px,3.2vw,42px)] leading-[1.12]">
          {f.title[0]}
          <span className="company-shine">{visitor.company}</span>
          {f.title[1]}
        </h2>
        {visitor.role && (
          <p className="mt-4 w-fit inline-flex items-center gap-2.5 px-3.5 py-[7px] rounded-full border border-cyan/40 bg-cyan/10 text-[14px] text-white">
            <span className="w-2 h-2 rounded-full bg-cyan" aria-hidden="true" />
            {f.role(visitor.role)}
          </p>
        )}

        <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {proofs.map((proof, index) => (
            <motion.article
              key={proof.link.to}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: 0.12 * index, ease: "easeOut" }}
              className="relative rounded-[20px] p-6 flex flex-col bg-tertiary border border-white/[0.08] hover:border-cyan/50 transition-colors"
            >
              <p className="text-cyan text-[13px] font-semibold tracking-[0.14em]">0{index + 1}</p>
              <h3 className="mt-2 text-white font-bold text-[19px] leading-[1.3]">{pick(proof.title)}</h3>
              <p className="mt-2.5 mb-4 text-secondary text-[15px] leading-[1.6]">{pick(proof.text)}</p>
              {/* Toute la carte est cliquable grâce au pseudo-élément du lien */}
              <Link
                href={href(proof.link.to)}
                data-umami-event="pour-vous-clic"
                data-umami-event-entreprise={visitor.company}
                className="mt-auto text-cyan text-[14px] font-semibold hover:underline after:absolute after:inset-0 after:rounded-[20px]"
              >
                {pick(proof.link.label)} →
              </Link>
            </motion.article>
          ))}
        </div>

        <a
          href="#contact"
          data-umami-event="pour-vous-contact"
          data-umami-event-entreprise={visitor.company}
          className="mt-7 inline-flex items-center justify-center min-h-[48px] px-6 rounded-[14px] bg-accent-hover hover:bg-[#6a3cf0] text-white font-semibold text-[16px] transition-colors duration-300"
        >
          {f.cta}
        </a>
      </motion.div>
    </section>
  );
};

export default ForCompany;
