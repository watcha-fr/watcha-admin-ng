// Room administration: name a room administrator (make_room_admin) and flag administrators among the members.

import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import CheckIcon from "@mui/icons-material/Check";
import {
  Autocomplete,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";
import { createContext, MouseEvent, ReactNode, useContext, useState } from "react";
import {
  Button,
  HttpError,
  useGetList,
  useGetManyReference,
  useNotify,
  useRecordContext,
  useRefresh,
  useTranslate,
} from "react-admin";

import { watchaPost } from "./api";

export const ROOM_ADMIN_LEVEL = 100;

type PowerLevels = { users?: Record<string, number>; users_default?: number };
type RoomAdmins = { levels?: PowerLevels; creators: string[] };

export const powerLevelOf = (userId: string, { levels, creators }: RoomAdmins) => {
  if (creators.includes(userId)) return Infinity;
  return levels?.users?.[userId] ?? levels?.users_default ?? 0;
};

export const makeRoomAdminErrorMessage = (error: unknown) => {
  const message = error instanceof HttpError ? String((error.body as { error?: string })?.error ?? error.message) : "";
  return message.includes("No local admin user")
    ? "watcha.rooms.make_admin.no_local_admin"
    : "watcha.rooms.make_admin.error";
};

const RoomAdminsContext = createContext<RoomAdmins | undefined>(undefined);

// Reads the room's m.room.power_levels (and, from room version 12, its creators) once for the members table.
export const RoomAdminsProvider = ({ children }: { children: ReactNode }) => {
  const record = useRecordContext();
  const { data } = useGetManyReference(
    "room_state",
    {
      target: "room_id",
      id: record?.id,
      pagination: { page: 1, perPage: 1000 },
      sort: { field: "type", order: "ASC" },
    },
    { enabled: !!record?.id }
  );
  const create = data?.find(event => event.type === "m.room.create");
  const creatorsCountAsAdmins = Number(record?.version) >= 12;
  const value = data
    ? {
        levels: data.find(event => event.type === "m.room.power_levels")?.content as PowerLevels | undefined,
        creators: creatorsCountAsAdmins
          ? [create?.sender, ...((create?.content?.additional_creators as string[]) ?? [])].filter(Boolean)
          : [],
      }
    : undefined;
  return <RoomAdminsContext.Provider value={value}>{children}</RoomAdminsContext.Provider>;
};

export const RoomAdminField = () => {
  const record = useRecordContext();
  const admins = useContext(RoomAdminsContext);
  if (!record || !admins) return null;
  return powerLevelOf(String(record.id), admins) >= ROOM_ADMIN_LEVEL ? <CheckIcon fontSize="small" /> : null;
};

const stop = (event: MouseEvent) => event.stopPropagation();

export const MakeRoomAdminButton = () => {
  const record = useRecordContext();
  const translate = useTranslate();
  const notify = useNotify();
  const refresh = useRefresh();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const { data: users = [], isFetching } = useGetList(
    "users",
    {
      pagination: { page: 1, perPage: 20 },
      sort: { field: "name", order: "ASC" },
      filter: { name: search, guests: true, deactivated: false },
    },
    { enabled: open && search.length >= 2 }
  );

  if (!record) return null;
  const roomId = String(record.room_id ?? record.id);

  const close = () => {
    setOpen(false);
    setSearch("");
    setUserId(null);
  };

  const confirm = async () => {
    if (!userId) return;
    setPending(true);
    try {
      await watchaPost(`/_synapse/admin/v1/rooms/${encodeURIComponent(roomId)}/make_room_admin`, { user_id: userId });
      notify("watcha.rooms.make_admin.done", { type: "success" });
      close();
      refresh();
    } catch (error) {
      notify(makeRoomAdminErrorMessage(error), { type: "error" });
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Button
        label="watcha.rooms.make_admin.action"
        onClick={event => {
          stop(event);
          setOpen(true);
        }}
      >
        <AdminPanelSettingsIcon />
      </Button>
      <Dialog open={open} onClose={close} onClick={stop} fullWidth maxWidth="sm">
        <DialogTitle>{translate("watcha.rooms.make_admin.title", { room: record.name || roomId })}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>{translate("watcha.rooms.make_admin.helper")}</DialogContentText>
          <Autocomplete
            options={users}
            loading={isFetching}
            filterOptions={options => options}
            getOptionLabel={user => (user.displayname ? `${user.displayname} (${user.id})` : String(user.id))}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            onInputChange={(_, value) => setSearch(value)}
            onChange={(_, user) => setUserId(user ? String(user.id) : null)}
            noOptionsText={translate(
              search.length < 2 ? "watcha.rooms.make_admin.type_more" : "watcha.rooms.make_admin.no_match"
            )}
            renderInput={params => (
              <TextField {...params} autoFocus label={translate("watcha.rooms.make_admin.user")} />
            )}
          />
        </DialogContent>
        <DialogActions>
          <Button label="ra.action.cancel" onClick={close} />
          <Button label="watcha.rooms.make_admin.confirm" onClick={confirm} disabled={!userId || pending} />
        </DialogActions>
      </Dialog>
    </>
  );
};
