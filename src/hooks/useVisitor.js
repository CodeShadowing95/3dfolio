import { useSyncExternalStore } from "react";

import { getVisitor } from "../utils/visitor";

const subscribe = () => () => {};
const none = () => null;

// { company, role } quand le lien contient ?pour=Entreprise, sinon null.
// Lu au navigateur seulement : la page générée à l'avance reste la même pour tout le monde.
const useVisitor = () => useSyncExternalStore(subscribe, getVisitor, none);

export default useVisitor;
