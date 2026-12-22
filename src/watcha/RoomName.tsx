// watcha+ name of a room without a name (direct messages, unnamed groups), built from its members like Element,
// and whether it is a direct message (in its creator's m.direct)
import { Chip } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslate } from "react-admin";

import { watchaGet } from "./api";
import { isDirect, joinNames, memberNames } from "./roomLabel";

type Room = { id?: unknown; room_id?: string; name?: string | null; canonical_alias?: string | null; creator?: string };

const enc = encodeURIComponent;

export const useRoomLabel = (room?: Room) => {
  const queryClient = useQueryClient();
  const roomId = room?.room_id ?? String(room?.id ?? "");
  const unnamed = !!room && !room.name && !room.canonical_alias;
  const { data } = useQuery({
    queryKey: ["watcha-room-label", roomId],
    enabled: unnamed && !!roomId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { state } = await watchaGet<{ state: never[] }>(`/_synapse/admin/v1/rooms/${enc(roomId)}/state`);
      const direct = room?.creator
        ? await queryClient
            .fetchQuery({
              queryKey: ["watcha-direct", room.creator],
              staleTime: 5 * 60_000,
              queryFn: () =>
                watchaGet<{ account_data?: { global?: { "m.direct"?: Record<string, string[]> } } }>(
                  `/_synapse/admin/v1/users/${enc(room.creator!)}/accountdata`
                ),
            })
            .then(r => r.account_data?.global?.["m.direct"])
            .catch(() => undefined)
        : undefined;
      return { names: memberNames(state), direct: isDirect(direct, roomId) };
    },
  });
  return data;
};

export const useRoomName = (room?: Room) => {
  const translate = useTranslate();
  const label = useRoomLabel(room);
  if (!room) return "";
  if (room.name || room.canonical_alias) return (room.name || room.canonical_alias) as string;
  if (!label?.names.length) return room.room_id ?? String(room.id ?? "");
  return joinNames(label.names, translate("watcha.rooms.and"), count =>
    translate("watcha.rooms.and_others", { smart_count: count })
  );
};

export const DirectChip = ({ room, short }: { room?: Room; short?: boolean }) => {
  const translate = useTranslate();
  const label = useRoomLabel(room);
  if (!label?.direct) return null;
  return (
    <Chip
      size="small"
      color="primary"
      variant="outlined"
      label={translate(short ? "watcha.rooms.direct_short" : "watcha.rooms.direct")}
      sx={short ? { ml: 1, height: 20, fontSize: "0.7rem" } : undefined}
    />
  );
};

export const RoomNameCell = ({ room }: { room?: Room }) => {
  const name = useRoomName(room);
  return (
    <>
      {name}
      <DirectChip room={room} short />
    </>
  );
};
