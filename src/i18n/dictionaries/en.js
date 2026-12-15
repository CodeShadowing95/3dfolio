// Interface texts in English (section content lives in src/constants)
const en = {
  common: {
    available: "Available now · Full-time",
    downloadCv: "Download my CV",
    contactMe: "Contact me",
    bookCall: "Book a 15-min call",
  },
  nav: {
    label: "Main navigation",
    links: { profil: "About", projets: "Projects", "expérience": "Experience", stack: "Stack", contact: "Contact" },
    openMenu: "Open menu",
    closeMenu: "Close menu",
    linkedinLabel: "Patrick Namegni's LinkedIn profile",
    githubLabel: "Patrick Namegni's GitHub profile",
    language: "Site language",
    lab: "AI lab",
  },
  hero: {
    // Greeting shown when the link holds ?pour=Company
    greeting: "For the team at",
    cubeFor: (company) => `For ${company}`,
    tagline: "I build the websites and apps people use every day, from the screen to the servers. Latest result: deployments 5 times faster.",
    recruiter: "Recruiter?",
    recruiterLink: "My profile in 30 seconds",
    scrollDown: "Scroll down to my profile",
    cubeSteps: ["Understand", "Design", "Build", "Ship"],
    cubeHint: "Click to shuffle",
    // The timer shown on the platform once the cube is solved
    cubeSolved: (seconds) => `Solved in ${seconds.toFixed(1)} s`,
    cubeChange: "Change the cube",
    // Play mode: the visitor turns the rows
    // The acronym written on a hidden face of the cube
    cubeAi: "AI",
    cubePlay: "Play",
    cubeStop: "Stop",
    cubePlayHint: "Your turn: drag a row",
    cubeWon: (moves) => `Well done! Solved in ${moves} move${moves > 1 ? "s" : ""}`,
  },
  forCompany: {
    eyebrow: (company) => `For ${company}`,
    title: ["What I can bring to ", "."],
    role: (role) => `Role: ${role}`,
    cta: "Let's talk",
  },
  achievements: {
    eyebrow: "Impact",
    title: "Results in numbers.",
  },
  recruiter: {
    close: "Close summary",
    mobility: "Open to roles anywhere in France · Driving licence",
    stack: "Main stack",
    figures: "Key figures",
    education: "Education",
    languages: "Languages",
    linkedin: "View my LinkedIn profile →",
  },
  preloader: {
    skip: "Click or press any key to skip",
  },
  scrollTop: {
    label: "Back to top of the page",
    title: "Back to top",
  },
};

export default en;
