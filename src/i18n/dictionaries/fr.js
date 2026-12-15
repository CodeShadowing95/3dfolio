// Textes de l'interface en français (le contenu des sections vit dans src/constants)
const fr = {
  common: {
    available: "Disponible immédiatement · CDI",
    downloadCv: "Télécharger mon CV",
    contactMe: "Me contacter",
    bookCall: "Réserver un appel de 15 min",
  },
  nav: {
    label: "Navigation principale",
    links: { profil: "Profil", projets: "Projets", "expérience": "Expérience", stack: "Stack", contact: "Contact" },
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    linkedinLabel: "Profil LinkedIn de Patrick Namegni",
    githubLabel: "Profil GitHub de Patrick Namegni",
    language: "Langue du site",
    lab: "Labo IA",
  },
  hero: {
    // Accueil affiché quand le lien contient ?pour=Entreprise
    greeting: "Pour l'équipe",
    cubeFor: (company) => `Pour ${company}`,
    tagline: "Je fabrique les sites et applications que les gens utilisent au quotidien, de l'écran jusqu'aux serveurs. Dernier résultat : une mise en ligne 5 fois plus rapide.",
    recruiter: "Recruteur ?",
    recruiterLink: "Mon profil en 30 secondes",
    scrollDown: "Descendre vers le profil",
    cubeSteps: ["Comprendre", "Concevoir", "Développer", "Livrer"],
    cubeHint: "Clique pour remélanger",
    // Le chrono affiché sur le plateau quand le cube est résolu
    cubeSolved: (seconds) => `Résolu en ${seconds.toFixed(1).replace(".", ",")} s`,
    cubeChange: "Changer de cube",
    // Mode jeu : le visiteur tourne lui-même les rangées
    // Le sigle écrit sur une face cachée du cube
    cubeAi: "IA",
    cubePlay: "Jouer",
    cubeStop: "Arrêter",
    cubePlayHint: "À toi : glisse une rangée",
    cubeWon: (moves) => `Bravo ! Résolu en ${moves} coup${moves > 1 ? "s" : ""}`,
  },
  forCompany: {
    eyebrow: (company) => `Pour ${company}`,
    title: ["Ce que je peux apporter à ", "."],
    role: (role) => `Poste visé : ${role}`,
    cta: "Parlons-en",
  },
  achievements: {
    eyebrow: "Impact",
    title: "Réalisations chiffrées.",
  },
  recruiter: {
    close: "Fermer le résumé",
    mobility: "Mobile partout en France · Permis B",
    stack: "Stack principale",
    figures: "En chiffres",
    education: "Formation",
    languages: "Langues",
    linkedin: "Voir mon profil LinkedIn →",
  },
  preloader: {
    skip: "Cliquez ou appuyez sur une touche pour passer",
  },
  scrollTop: {
    label: "Remonter en haut de la page",
    title: "Remonter en haut",
  },
};

export default fr;
