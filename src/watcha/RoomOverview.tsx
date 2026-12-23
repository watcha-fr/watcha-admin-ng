import GroupWorkIcon from "@mui/icons-material/GroupWork";
import HttpsIcon from "@mui/icons-material/Https";
import MeetingRoomIcon from "@mui/icons-material/MeetingRoom";
import NoEncryptionIcon from "@mui/icons-material/NoEncryption";
import { Box, Card, CardContent, Chip, Divider, Typography } from "@mui/material";
import { ReactNode } from "react";
import { ReferenceField, TextField, useRecordContext, useTranslate } from "react-admin";

import AvatarField from "../components/AvatarField";
import { DirectChip, useRoomLabel, useRoomName } from "./RoomName";

// Only accounts of this server have a page in the console: the creator of a federated room may come from elsewhere.
const isLocalUser = (userId: string) => {
  const server = localStorage.getItem("home_server");
  return !server || userId.endsWith(`:${server}`);
};

const Item = ({ label, children }: { label: string; children: ReactNode }) => {
  const translate = useTranslate();
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary">
        {translate(label)}
      </Typography>
      <Typography variant="body2" component="div" sx={{ wordBreak: "break-word" }}>
        {children ?? "-"}
      </Typography>
    </Box>
  );
};

const Panel = ({ title, children }: { title: string; children: ReactNode }) => {
  const translate = useTranslate();
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          {translate(title)}
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>{children}</Box>
      </CardContent>
    </Card>
  );
};

export const WatchaRoomOverview = () => {
  const translate = useTranslate();
  const record = useRecordContext();
  const name = useRoomName(record);
  const direct = useRoomLabel(record)?.direct;
  if (!record) return null;

  const enumLabel = (field: string) =>
    record[field] ? translate(`resources.rooms.enums.${field}.${record[field]}`, { _: record[field] }) : undefined;
  const isSpace = record.room_type === "m.space";
  const avatarRecord = { ...record, avatar_url: record.avatar_url ?? record.avatar };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, py: 1, width: "100%" }}>
      <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 3, alignItems: "flex-start" }}>
        <AvatarField
          source="avatar_src"
          record={avatarRecord}
          initialFrom={name}
          sx={{ height: 96, width: 96, fontSize: 40 }}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" sx={{ wordBreak: "break-word" }}>
            {name}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ wordBreak: "break-all" }}>
            {record.room_id}
          </Typography>
          {record.canonical_alias && (
            <Typography variant="body2" color="text.secondary" sx={{ wordBreak: "break-all" }}>
              {record.canonical_alias}
            </Typography>
          )}
          {record.topic && (
            <Typography variant="body2" sx={{ mt: 1, whiteSpace: "pre-wrap" }}>
              {record.topic}
            </Typography>
          )}
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 1 }}>
            {direct ? (
              <DirectChip room={record} />
            ) : (
              <Chip
                size="small"
                variant="outlined"
                icon={isSpace ? <GroupWorkIcon fontSize="small" /> : <MeetingRoomIcon fontSize="small" />}
                label={translate(isSpace ? "watcha.rooms.space" : "watcha.rooms.room")}
              />
            )}
            <Chip
              size="small"
              variant="outlined"
              color={record.encryption ? "success" : "default"}
              icon={record.encryption ? <HttpsIcon fontSize="small" /> : <NoEncryptionIcon fontSize="small" />}
              label={
                record.encryption ? translate("watcha.rooms.encrypted") : translate("resources.rooms.enums.unencrypted")
              }
            />
            {record.version && <Chip size="small" variant="outlined" label={`v${record.version}`} />}
            {record.public && (
              <Chip size="small" variant="outlined" color="info" label={translate("watcha.rooms.in_directory")} />
            )}
            {record.federatable && (
              <Chip size="small" variant="outlined" label={translate("resources.rooms.fields.federatable")} />
            )}
          </Box>
        </Box>
      </Box>

      <Divider />

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
        <Panel title="synapseadmin.rooms.tabs.detail">
          <Item label="resources.rooms.fields.joined_members">{record.joined_members}</Item>
          <Item label="resources.rooms.fields.joined_local_members">{record.joined_local_members}</Item>
          <Item label="resources.rooms.fields.joined_local_devices">{record.joined_local_devices}</Item>
          <Item label="resources.rooms.fields.state_events">{record.state_events}</Item>
        </Panel>
        <Panel title="synapseadmin.rooms.tabs.permission">
          <Item label="resources.rooms.fields.join_rules">{enumLabel("join_rules")}</Item>
          <Item label="resources.rooms.fields.guest_access">{enumLabel("guest_access")}</Item>
          <Item label="resources.rooms.fields.history_visibility">{enumLabel("history_visibility")}</Item>
          <Item label="resources.rooms.fields.creator">
            {record.creator && !isLocalUser(record.creator) ? (
              record.creator
            ) : record.creator ? (
              <ReferenceField source="creator" reference="users" link="edit">
                <TextField source="displayname" emptyText={record.creator} />
              </ReferenceField>
            ) : undefined}
          </Item>
        </Panel>
      </Box>
    </Box>
  );
};
