// Recherche de salon : Synapse ne reconnaît l'identifiant qu'exact, « ! » compris ; on tolère les espaces et l'oubli du « ! ».

const ROOM_ID_WITHOUT_BANG = /^[A-Za-z0-9]+:[A-Za-z0-9.-]+(:\d+)?$/;

export const normalizeRoomSearch = (term?: string) => {
  const trimmed = term?.trim();
  if (!trimmed) return undefined;
  return ROOM_ID_WITHOUT_BANG.test(trimmed) ? `!${trimmed}` : trimmed;
};
