// Outils WebMCP déclarés au chargement de chaque page, pour les agents IA intégrés au navigateur.
// Script autonome placé dans <head> : il ne dépend ni de React ni de la 3D, il fonctionne donc
// même si le reste de la page met du temps à charger.
// - profil_patrick_namegni (lecture seule) : renvoie tout le portfolio en Markdown (/index.md).
// Le formulaire de contact est un second outil, déclaré directement sur le <form> (voir Contact.jsx) :
// l'agent peut le remplir, mais c'est toujours le visiteur qui clique sur Envoyer.
const descriptions = {
  fr: "Profil complet de Patrick Namegni, développeur full-stack disponible en CDI : présentation, chiffres clés, projets, expériences, formation, langues et contact, au format Markdown.",
  en: "Full profile of Patrick Namegni, full-stack developer available for a permanent role: summary, key figures, projects, experience, education, languages and contact, in Markdown.",
};

export const agentToolsScript = (locale) => {
  const url = locale === "en" ? "/en/index.md" : "/index.md";
  return `try{var mc=document.modelContext||navigator.modelContext;if(mc&&typeof mc.registerTool==="function"){mc.registerTool({name:"profil_patrick_namegni",description:${JSON.stringify(descriptions[locale])},inputSchema:{type:"object",properties:{}},annotations:{readOnlyHint:true},execute:function(){return fetch(${JSON.stringify(url)}).then(function(r){return r.text()})}})}}catch(e){}`;
};
