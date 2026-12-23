import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import GavelIcon from "@mui/icons-material/Gavel";
import LockIcon from "@mui/icons-material/Lock";
import MeetingRoomIcon from "@mui/icons-material/MeetingRoom";
import { Box, Chip, Divider, Paper, Typography } from "@mui/material";
import { ReactNode } from "react";
import {
  BooleanInput,
  PasswordInput,
  SelectInput,
  TextInput,
  useGetManyReference,
  useLocale,
  useRecordContext,
  useTranslate,
} from "react-admin";

import AvatarField from "../components/AvatarField";
import { DATE_FORMAT } from "../components/date";

const choices_type = [
  { id: "bot", name: "bot" },
  { id: "support", name: "support" },
];

const IconLabel = ({ icon, label }: { icon: ReactNode; label: string }) => {
  const translate = useTranslate();
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}>
      {icon}
      {translate(label)}
    </Box>
  );
};

const UserInfoChips = () => {
  const record = useRecordContext();
  const translate = useTranslate();
  const locale = useLocale();
  const { total: joinedRooms } = useGetManyReference(
    "joined_rooms",
    { target: "user_id", id: record?.id, pagination: { page: 1, perPage: 1 }, sort: { field: "id", order: "ASC" } },
    { enabled: !!record?.id }
  );
  if (!record) return null;

  const created = record.creation_ts_ms
    ? new Date(record.creation_ts_ms).toLocaleDateString(locale, DATE_FORMAT)
    : undefined;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1, width: "100%" }}>
      {created && (
        <Chip
          icon={<CalendarTodayIcon />}
          label={`${translate("resources.users.fields.creation_ts_ms")} : ${created}`}
          variant="outlined"
        />
      )}
      {joinedRooms !== undefined && (
        <Chip
          icon={<MeetingRoomIcon />}
          label={`${translate("watcha.users.fields.joined_rooms")} : ${joinedRooms}`}
          variant="outlined"
        />
      )}
      {record.consent_version && (
        <Chip
          icon={<GavelIcon />}
          label={`${translate("resources.users.fields.consent_version")} : ${record.consent_version}`}
          variant="outlined"
        />
      )}
    </Box>
  );
};

export const WatchaUserOverview = () => {
  const translate = useTranslate();

  return (
    <Box sx={{ width: "100%" }}>
      <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 4, width: "100%", mb: 2, mt: 1 }}>
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 180, gap: 2 }}>
          <AvatarField source="avatar_src" sx={{ height: 120, width: 120, fontSize: 48 }} />
          <UserInfoChips />
        </Box>
        <Box sx={{ flex: 1 }}>
          <TextInput source="id" readOnly fullWidth />
          <TextInput source="displayname" fullWidth />
          <SelectInput source="user_type" choices={choices_type} translateChoice={false} resettable fullWidth />
          <PasswordInput
            source="password"
            autoComplete="new-password"
            helperText="resources.users.helper.password"
            fullWidth
          />
        </Box>
      </Box>

      <Divider sx={{ width: "100%", my: 2 }} />

      <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 4, width: "100%" }}>
        <Box sx={{ flex: 1 }}>
          <BooleanInput
            source="locked"
            label={
              <IconLabel icon={<LockIcon fontSize="small" color="warning" />} label="watcha.users.fields.disabled" />
            }
            helperText="watcha.users.helper.disabled"
          />
        </Box>
        <Paper variant="outlined" sx={{ flex: 1, p: 2, borderColor: "error.main", borderStyle: "dashed" }}>
          <Typography variant="subtitle2" color="error" sx={{ mb: 1 }}>
            {translate("watcha.users.danger_zone")}
          </Typography>
          <BooleanInput
            source="admin"
            label={
              <IconLabel icon={<AdminPanelSettingsIcon fontSize="small" />} label="resources.users.fields.admin" />
            }
            helperText="watcha.users.helper.admin"
          />
        </Paper>
      </Box>
    </Box>
  );
};
