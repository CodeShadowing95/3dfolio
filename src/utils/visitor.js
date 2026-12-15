import { track } from "./analytics";

const STORAGE_KEY = "visiteur";
const MAX_COMPANY = 40;
const MAX_ROLE = 50;

// Nettoie un texte reçu dans le lien : lettres, chiffres, espaces et & ' . - / + # uniquement
const clean = (value, max) =>
  (value ?? "")
    .replace(/[^\p{L}\p{N} &'./+#-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max + 1);

// Un nom affichable : au moins deux lettres, pas trop long, pas d'adresse de site,
// et aucun mot long sans voyelle (texte tapé au hasard)
const VOWELS = /[aeiouyàâäéèêëîïôöùûüœ]/i;
const looksLikeName = (value, max) =>
  value.length >= 2 &&
  value.length <= max &&
  (value.match(/\p{L}/gu) ?? []).length >= 2 &&
  !/https?|www\.|\.(com|fr|net|org|io)\b/i.test(value) &&
  value.split(/[ &'./+#-]+/).every((word) => word.length < 5 || VOWELS.test(word));

// « sixense digital » devient « Sixense Digital » ; un nom déjà mis en forme (« BNP Paribas », « eBay ») n'est pas touché
const format = (value) =>
  value === value.toLowerCase() ? value.replace(/(^|[ '-])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase()) : value;

const read = (fn) => {
  try {
    return fn();
  } catch {
    return null;
  }
};

const fromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  const company = clean(params.get("pour"), MAX_COMPANY);
  if (!looksLikeName(company, MAX_COMPANY)) return null;
  const role = clean(params.get("poste"), MAX_ROLE);
  return { company: format(company), role: looksLikeName(role, MAX_ROLE) ? role : "" };
};

const fromSession = () => {
  const saved = read(() => JSON.parse(sessionStorage.getItem(STORAGE_KEY)));
  return saved && typeof saved.company === "string" ? { company: saved.company, role: saved.role || "" } : null;
};

// Les filtres de sécurité des messageries ouvrent le lien avant le destinataire, sans jamais défiler ni bouger la souris.
// On ne compte donc la visite dans Umami qu'après un vrai geste, et au moins 3 secondes passées sur la page.
const HUMAN_SIGNALS = ["scroll", "pointermove", "touchstart", "keydown"];
const HUMAN_DELAY = 3000;
const countWhenHuman = (visitor) => {
  const loadedAt = Date.now();
  const onSignal = () => {
    HUMAN_SIGNALS.forEach((name) => window.removeEventListener(name, onSignal));
    window.setTimeout(
      () => {
        if (read(() => sessionStorage.getItem(`${STORAGE_KEY}-compte`)) === visitor.company) return;
        read(() => sessionStorage.setItem(`${STORAGE_KEY}-compte`, visitor.company));
        track("visite-personnalisee", { entreprise: visitor.company, ...(visitor.role && { poste: visitor.role }) });
      },
      Math.max(0, HUMAN_DELAY - (Date.now() - loadedAt))
    );
  };
  HUMAN_SIGNALS.forEach((name) => window.addEventListener(name, onSignal, { passive: true }));
};

let cached;

// Entreprise (et poste) passés dans le lien, ex : patrktech.com/?pour=Capgemini&poste=Développeur+React.
// Gardés pour la session, pour rester affichés au retour d'une fiche projet. Une valeur illisible est ignorée.
export const getVisitor = () => {
  if (typeof window === "undefined") return null;
  if (cached !== undefined) return cached;
  const visitor = fromUrl();
  if (visitor) {
    read(() => sessionStorage.setItem(STORAGE_KEY, JSON.stringify(visitor)));
    countWhenHuman(visitor);
  }
  cached = visitor ?? fromSession();
  return cached;
};
