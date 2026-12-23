// Recherche d'utilisateur : Synapse cherche dans la partie locale de l'identifiant (entre « @ » et « : ») et le nom
// d'affichage ; un identifiant collé en entier, ou son début « @abc », ne trouverait rien. Une adresse de courriel
// tapée comme nom d'affichage ne commence pas par « @ » : elle passe telle quelle.

export const normalizeUserSearch = (term?: string) => {
  const trimmed = term?.trim();
  if (!trimmed) return undefined;
  if (!trimmed.startsWith("@")) return trimmed;
  return trimmed.slice(1).split(":")[0] || undefined;
};
