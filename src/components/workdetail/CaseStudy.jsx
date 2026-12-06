"use client";

import PropTypes from "prop-types";
import { motion } from "framer-motion";

import { useI18n } from "../../i18n/I18nProvider";

// Étude de cas d'un projet client : chiffres clés, problème et objectif, démarche en étapes,
// résultats et méthode. Affichée sur la fiche projet quand details.caseStudy existe.
const copy = {
  fr: {
    eyebrow: "Étude de cas",
    title: "Problème, démarche, résultats",
    metrics: "Chiffres clés",
    problem: "Le problème",
    goal: "L'objectif",
    steps: "La démarche",
    results: "Les résultats",
    method: "Méthode",
  },
  en: {
    eyebrow: "Case study",
    title: "Problem, approach, results",
    metrics: "Key figures",
    problem: "The problem",
    goal: "The goal",
    steps: "The approach",
    results: "The results",
    method: "Method",
  },
};

const eyebrowClass = "text-[12px] uppercase tracking-[0.2em] font-semibold";
const gradientBorder =
  "border border-transparent [background:linear-gradient(#100d25,#100d25)_padding-box,linear-gradient(135deg,#22d3ee,#804dee)_border-box]";

const reveal = {
  hidden: { opacity: 0, y: 18 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.45, delay: i * 0.06 } }),
};

const SparkIcon = ({ color }) => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
  </svg>
);
SparkIcon.propTypes = { color: PropTypes.string.isRequired };

const CaseStudy = ({ data, results, theme }) => {
  const { locale } = useI18n();
  const text = copy[locale];
  const accent = theme?.accent ?? "#22d3ee";
  const deep = theme?.deep ?? "#1d1450";
  const night = theme?.night ?? "#050816";

  return (
    <section id="etude-de-cas" aria-labelledby="etude-de-cas-titre" className="mt-16">
      <p className={`${eyebrowClass}`} style={{ color: accent }}>
        {text.eyebrow}
      </p>
      <h2 id="etude-de-cas-titre" className="mt-2 text-white font-black text-[clamp(28px,3.6vw,44px)] leading-[1.1] max-w-[820px]">
        {data.title ?? text.title}
      </h2>

      {/* Chiffres clés, sur les couleurs du client */}
      {data.metrics?.length > 0 && (
        <div
          className="relative mt-8 rounded-[28px] overflow-hidden border border-white/[0.08] p-5 sm:p-8"
          style={{ background: `radial-gradient(1100px 600px at 70% 20%, ${deep} 0%, ${night} 75%)` }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.14] [background:radial-gradient(circle,rgba(255,255,255,.6)_1px,transparent_1.5px)_0_0/36px_36px]"
          />
          <h3 className="sr-only">{text.metrics}</h3>
          <ul className="relative grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {data.metrics.map((metric, i) => (
              <motion.li
                key={metric.label}
                custom={i}
                variants={reveal}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.4 }}
                className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4 sm:p-6"
              >
                <p className="font-black leading-none text-[34px] sm:text-[48px] tabular-nums" style={{ color: accent }}>
                  {metric.value}
                </p>
                <p className="mt-2.5 text-[13px] sm:text-[15px] leading-[1.45] text-[#e8e4f6]">{metric.label}</p>
              </motion.li>
            ))}
          </ul>
        </div>
      )}

      {/* Problème puis objectif */}
      {(data.problem || data.goal) && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.problem && (
            <div className="bg-tertiary border border-white/[0.08] rounded-[20px] p-6">
              <p className={`${eyebrowClass} text-secondary`}>{text.problem}</p>
              <p className="mt-3 text-[16px] leading-[1.7] text-[#dfd9ff]">{data.problem}</p>
            </div>
          )}
          {data.goal && (
            <div className={`rounded-[20px] p-6 ${gradientBorder}`}>
              <p className={`${eyebrowClass} text-cyan`}>{text.goal}</p>
              <p className="mt-3 text-[16px] leading-[1.7] text-white">{data.goal}</p>
            </div>
          )}
        </div>
      )}

      {/* Démarche : étapes numérotées reliées par un filet */}
      {data.steps?.length > 0 && (
        <div className="mt-12">
          <h3 className="text-white text-[22px] sm:text-[24px] font-bold">{text.steps}</h3>
          <ol className="relative mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <span
              aria-hidden="true"
              className="hidden xl:block absolute left-6 right-6 top-[27px] h-px bg-[linear-gradient(90deg,#22d3ee,#804dee)] opacity-50"
            />
            {data.steps.map((step, i) => (
              <motion.li
                key={step.title}
                custom={i}
                variants={reveal}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.3 }}
                className="relative flex flex-col gap-3"
              >
                <span
                  className="relative z-10 inline-flex items-center justify-center w-[54px] h-[54px] rounded-full border font-mono font-bold text-[15px]"
                  style={{ color: accent, borderColor: `${accent}66`, background: night }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="flex-1 bg-tertiary border border-white/[0.08] rounded-[20px] p-5">
                  <p className="text-white font-bold text-[17px]">{step.title}</p>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-[#dfd9ff]">{step.text}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      )}

      {/* Résultats et méthode */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-4">
        {results?.length > 0 && (
          <div className={`rounded-[20px] p-6 ${gradientBorder}`}>
            <h3 className="text-white text-[22px] font-bold">{text.results}</h3>
            <ul className="mt-4 flex flex-col gap-3">
              {results.map((item) => (
                <li key={item} className="flex gap-3 text-[15px] leading-[1.6] text-[#dfd9ff]">
                  <span aria-hidden="true" className="mt-[9px] w-1.5 h-1.5 rounded-full shrink-0" style={{ background: accent }} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        {data.method && (
          <div className="rounded-[20px] p-6 border border-white/[0.08]" style={{ background: `linear-gradient(160deg, ${deep}55, transparent 70%)` }}>
            <div className="flex items-center gap-2.5">
              <SparkIcon color={accent} />
              <h3 className={`${eyebrowClass}`} style={{ color: accent }}>
                {text.method}
              </h3>
            </div>
            <p className="mt-3 text-[15px] leading-[1.7] text-white">{data.method}</p>
          </div>
        )}
      </div>
    </section>
  );
};

CaseStudy.propTypes = {
  data: PropTypes.shape({
    title: PropTypes.string,
    problem: PropTypes.string,
    goal: PropTypes.string,
    method: PropTypes.string,
    steps: PropTypes.arrayOf(PropTypes.shape({ title: PropTypes.string, text: PropTypes.string })),
    metrics: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.string, label: PropTypes.string })),
  }).isRequired,
  results: PropTypes.arrayOf(PropTypes.string),
  theme: PropTypes.shape({
    accent: PropTypes.string,
    deep: PropTypes.string,
    night: PropTypes.string,
  }),
};

export default CaseStudy;
