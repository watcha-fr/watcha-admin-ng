// Name of a room without m.room.name, as Element builds it: its members' display names.

type StateEvent = { type: string; state_key?: string; content?: { membership?: string; displayname?: string } };

export const MAX_NAMES = 3;

export const memberNames = (state: StateEvent[]) =>
  state
    .filter(e => e.type === "m.room.member" && ["join", "invite"].includes(e.content?.membership ?? ""))
    .map(e => e.content?.displayname || e.state_key || "")
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

export const joinNames = (names: string[], and: string, others: (count: number) => string) => {
  if (names.length <= 1) return names.join("");
  if (names.length <= MAX_NAMES) return `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`;
  return `${names.slice(0, MAX_NAMES).join(", ")} ${others(names.length - MAX_NAMES)}`;
};

export const isDirect = (direct: Record<string, string[]> | undefined, roomId: string) =>
  Object.values(direct ?? {}).some(rooms => Array.isArray(rooms) && rooms.includes(roomId));
