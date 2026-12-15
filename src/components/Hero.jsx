"use client";

import { Suspense, useCallback, useState } from "react";
import { motion } from "framer-motion";

import { BOOKING_URL } from "../constants";
import { track } from "../utils/analytics";
import useMounted from "../hooks/useMounted";
import useVisitor from "../hooks/useVisitor";
import { HeroCubeCanvas } from "./canvas";
import { HeroCubeFallback } from "./canvas/HeroCube";
import RecruiterPanel from "./RecruiterPanel";
import RoleTitle from "./RoleTitle";
import { useI18n } from "../i18n/I18nProvider";

// Bouton principal en #7c4dff : le blanc sur #915eff n'atteint que 4,0:1 de contraste
export const primaryButton =
  "inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 rounded-[14px] bg-accent-hover hover:bg-[#6a3cf0] text-white font-semibold text-[16px] shadow-[0_14px_36px_-14px_rgba(145,94,255,0.8)] transition-colors duration-300";
export const secondaryButton =
  "inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 rounded-[14px] border border-white/40 hover:border-white hover:bg-white/10 text-white font-semibold text-[16px] transition-colors duration-300";

const reveal = (delay) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: "easeOut" },
});

const Hero = () => {
  const [panelOpen, setPanelOpen] = useState(false);
  const mounted = useMounted();
  const { t } = useI18n();
  const visitor = useVisitor();
  // « Disponible immédiatement · CDI » : les deux moitiés servent au billet d'invitation
  const [availableWhen, availableContract] = t.common.available.split(" · ");
  const closePanel = useCallback(() => setPanelOpen(false), []);
  const openPanel = () => {
    setPanelOpen(true);
    track("panneau-recruteur-ouvert");
  };

  return (
    <section className="relative w-full">
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-12 pt-[104px] lg:pt-[120px] flex flex-col xl:flex-row xl:items-center gap-4 xl:gap-8">
        <div className="xl:flex-[1_1_56%] min-w-0 flex flex-col gap-5 sm:gap-6">
          {visitor ? (
            // Lien personnalisé (?pour=Entreprise) : un billet d'invitation en deux volets séparés par des pointillés,
            // l'entreprise invitée d'un côté, ma disponibilité de l'autre. Le nom ne passe jamais à la ligne :
            // sa taille s'adapte, et un nom très long est coupé par « … »
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 180, damping: 16, delay: 0.3 }}
              className="company-greeting w-fit max-w-full flex flex-col sm:flex-row rounded-2xl text-white"
            >
              <p className="min-w-0 flex flex-col gap-0.5 px-4 py-2.5">
                <span className="text-[12px] sm:text-[13px] uppercase tracking-[0.14em] text-secondary whitespace-nowrap">
                  {t.hero.greeting}
                </span>
                <span
                  className={`company-shine font-bold leading-[1.25] whitespace-nowrap overflow-hidden text-ellipsis ${
                    visitor.company.length > 24 ? "text-[17px] sm:text-[22px]" : "text-[20px] sm:text-[24px]"
                  }`}
                >
                  {visitor.company}
                </span>
              </p>
              {/* Sur mobile, ce volet tient sur une seule ligne pour ne pas repousser le nom et le cube */}
              <p className="shrink-0 flex flex-row sm:flex-col items-center sm:items-start gap-2 sm:gap-0.5 px-4 py-2 sm:py-2.5 border-t sm:border-t-0 sm:border-l border-dashed border-cyan/45">
                <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] uppercase tracking-[0.14em] text-secondary whitespace-nowrap">
                  <span className="company-dot w-2 h-2 rounded-full bg-cyan shadow-[0_0_10px_#22d3ee]" aria-hidden="true" />
                  {availableWhen}
                </span>
                <span className="sm:hidden text-secondary" aria-hidden="true">·</span>
                <span className="font-bold leading-[1.25] whitespace-nowrap text-[14px] sm:text-[24px]">{availableContract}</span>
              </p>
            </motion.div>
          ) : (
            <motion.p
              {...reveal(0)}
              className="inline-flex items-center gap-2.5 w-fit px-4 py-2 rounded-full border border-cyan/40 bg-cyan/10 text-[13px] sm:text-[14px] text-white"
            >
              <span className="w-2 h-2 rounded-full bg-cyan shadow-[0_0_10px_#22d3ee]" aria-hidden="true" />
              {t.common.available}
            </motion.p>
          )}

          <motion.h1
            {...reveal(0.08)}
            className="font-black text-accent text-[42px] xs:text-[52px] sm:text-[68px] lg:text-[76px] leading-[1.04] xl:whitespace-nowrap"
          >
            Patrick NAMEGNI
          </motion.h1>

          <motion.p {...reveal(0.16)} className="font-medium text-[#dfd9ff] text-[21px] sm:text-[26px] lg:text-[32px]">
            <RoleTitle accentClassName="text-accent" />
          </motion.p>

          <motion.p {...reveal(0.24)} className="max-w-[560px] font-light text-white-100 text-[16px] sm:text-[18px] leading-[1.65]">
            {t.hero.tagline}
          </motion.p>

          {/* Les boutons CV et contact ne sont plus dans le hero : ils restent dans la barre de navigation */}
          {BOOKING_URL && (
            <motion.div {...reveal(0.32)} className="mt-2 flex">
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-umami-event="rdv-clic"
                data-umami-event-emplacement="hero"
                className={`${secondaryButton} border-cyan/55 hover:border-cyan hover:bg-cyan/10`}
              >
                {t.common.bookCall}
              </a>
            </motion.div>
          )}

          <motion.button
            {...reveal(0.4)}
            type="button"
            onClick={openPanel}
            className="inline-flex items-center gap-3 w-fit min-h-[44px] text-[15px] text-white-100 hover:text-white group"
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-cyan/15 text-cyan" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
              </svg>
            </span>
            <span>
              {t.hero.recruiter}{" "}
              <span className="underline decoration-cyan/60 underline-offset-[5px] group-hover:decoration-cyan">
                {t.hero.recruiterLink}
              </span>
            </span>
          </motion.button>
        </div>

        {/* Rubik's Cube PN : sous le texte jusqu'à 1280 px, à droite au-delà.
            À droite, la hauteur suit celle de la fenêtre pour que le cube et son texte restent visibles sans défiler */}
        <div className="xl:flex-[1_1_44%] min-w-0 h-[320px] sm:h-[440px] xl:h-[clamp(380px,calc(100svh-190px),600px)]">
          {mounted ? (
            <Suspense fallback={<HeroCubeFallback />}>
              <HeroCubeCanvas
                steps={t.hero.cubeSteps}
                hint={t.hero.cubeHint}
                solved={t.hero.cubeSolved}
                changeLabel={t.hero.cubeChange}
                playLabel={t.hero.cubePlay}
                stopLabel={t.hero.cubeStop}
                playHint={t.hero.cubePlayHint}
                won={t.hero.cubeWon}
                aiText={t.hero.cubeAi}
                welcome={visitor && visitor.company.length <= 20 ? t.hero.cubeFor(visitor.company) : ""}
              />
            </Suspense>
          ) : (
            <HeroCubeFallback />
          )}
        </div>
      </div>

      <div className="relative z-10 hidden sm:flex justify-center pt-2 pb-10">
        <a
          href="#profil"
          aria-label={t.hero.scrollDown}
          className="w-[34px] h-[60px] rounded-[20px] border-[3px] border-secondary flex justify-center pt-2.5 box-border"
        >
          <motion.span
            animate={{ y: [0, 18, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            className="w-2.5 h-2.5 rounded-full bg-secondary"
          />
        </a>
      </div>

      <RecruiterPanel open={panelOpen} onClose={closePanel} />
    </section>
  );
};

export default Hero;
