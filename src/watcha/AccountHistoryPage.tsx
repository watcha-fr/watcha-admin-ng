import {
  Avatar,
  Chip,
  InputAdornment,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TablePagination,
  TableSortLabel,
  TextField,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { useEffect, useMemo, useState } from "react";
import { useTranslate } from "react-admin";

import { watchaGet } from "./api";
import { authenticatedThumbnail } from "./identity";
import { useWatchaConfig } from "./useWatchaConfig";
import { WatchaPage } from "./WatchaPage";

const PATH = "/_synapse/admin/v1/watcha_user_audit_log";

export interface AuditEntry {
  id?: string | number;
  timestamp: number | string;
  user_id: string;
  display_name?: string;
  avatar_url?: string;
  action: string;
  email?: string;
  threepids?: { medium: string; address: string }[];
}

const ACTION_COLORS: Record<string, "success" | "warning" | "info" | "error"> = {
  CREATE: "success",
  DEACTIVATE: "warning",
  REACTIVATE: "info",
  DELETE: "error",
};

const emailOfEntry = (entry: AuditEntry) =>
  entry.email || entry.threepids?.find(t => t.medium === "email")?.address || "";

export const entriesOf = (json: unknown): AuditEntry[] => {
  if (Array.isArray(json)) return json as AuditEntry[];
  if (json && typeof json === "object") {
    const list = Object.values(json).find(Array.isArray);
    if (list) return list as AuditEntry[];
  }
  return [];
};

// The servlet sends ISO strings; milliseconds are accepted too.
export const timeOf = (entry: AuditEntry) =>
  typeof entry.timestamp === "number" ? entry.timestamp : Date.parse(entry.timestamp) || 0;

export const latestPerUser = (entries: AuditEntry[]) => {
  const latest = new Map<string, AuditEntry>();
  for (const entry of entries) {
    const known = latest.get(entry.user_id);
    if (!known || timeOf(entry) > timeOf(known)) latest.set(entry.user_id, entry);
  }
  return [...latest.values()];
};

const EntryAvatar = ({ entry }: { entry: AuditEntry }) => {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let alive = true;
    if (entry.avatar_url)
      authenticatedThumbnail(entry.avatar_url).then(url => {
        if (alive) setSrc(url);
      });
    return () => {
      alive = false;
    };
  }, [entry.avatar_url]);
  return (
    <Avatar alt={entry.display_name || entry.user_id} src={src} sx={{ width: 32, height: 32 }}>
      {(entry.display_name || entry.user_id.replace(/^@/, ""))[0]?.toUpperCase()}
    </Avatar>
  );
};

const EmailCell = ({ entry }: { entry: AuditEntry }) => {
  const [email, setEmail] = useState(emailOfEntry(entry));

  useEffect(() => {
    if (email) return;
    let alive = true;
    watchaGet<{ threepids?: AuditEntry["threepids"] }>(
      `/_synapse/admin/v2/users/${encodeURIComponent(entry.user_id)}`
    ).then(
      user => {
        const found = user.threepids?.find(t => t.medium === "email")?.address;
        if (alive && found) setEmail(found);
      },
      () => undefined
    );
    return () => {
      alive = false;
    };
  }, [entry.user_id, email]);

  return <>{email}</>;
};

export const AccountHistoryPage = () => {
  const translate = useTranslate();
  const { state, data, error } = useWatchaConfig<unknown>(PATH);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return latestPerUser(entriesOf(data))
      .filter(e => !action || e.action === action)
      .filter(
        e =>
          !needle || [e.user_id, e.display_name, emailOfEntry(e)].some(value => value?.toLowerCase().includes(needle))
      )
      .sort((a, b) => (ascending ? timeOf(a) - timeOf(b) : timeOf(b) - timeOf(a)));
  }, [data, search, action, ascending]);

  useEffect(() => setPage(0), [search, action]);

  return (
    <WatchaPage
      title="resources.account_history.name"
      state={state}
      error={error}
      filters={
        <>
          <TextField
            variant="filled"
            size="small"
            sx={{ minWidth: 260 }}
            label={translate("watcha.history.search")}
            value={search}
            onChange={e => setSearch(e.target.value)}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <SearchIcon color="disabled" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            variant="filled"
            size="small"
            sx={{ minWidth: 200 }}
            label={translate("watcha.history.action")}
            value={action}
            onChange={e => setAction(e.target.value)}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">{translate("watcha.history.all_actions")}</MenuItem>
            {Object.keys(ACTION_COLORS).map(key => (
              <MenuItem key={key} value={key}>
                {translate(`watcha.history.actions.${key}`)}
              </MenuItem>
            ))}
          </TextField>
        </>
      }
    >
      <Table size="small" sx={{ "& th": { whiteSpace: "nowrap" } }}>
        <TableHead>
          <TableRow>
            <TableCell />
            <TableCell>{translate("watcha.history.fields.user_id")}</TableCell>
            <TableCell>{translate("watcha.history.fields.display_name")}</TableCell>
            <TableCell>{translate("watcha.history.fields.email")}</TableCell>
            <TableCell>{translate("watcha.history.action")}</TableCell>
            <TableCell sortDirection={ascending ? "asc" : "desc"}>
              <TableSortLabel active direction={ascending ? "asc" : "desc"} onClick={() => setAscending(!ascending)}>
                {translate("watcha.history.fields.timestamp")}
              </TableSortLabel>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.slice(page * perPage, (page + 1) * perPage).map(entry => {
            const color = ACTION_COLORS[entry.action];
            return (
              <TableRow key={`${entry.user_id}-${entry.timestamp}`}>
                <TableCell>
                  <EntryAvatar entry={entry} />
                </TableCell>
                <TableCell>{entry.user_id}</TableCell>
                <TableCell>{entry.display_name}</TableCell>
                <TableCell>
                  <EmailCell entry={entry} />
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={color ?? "default"}
                    label={color ? translate(`watcha.history.actions.${entry.action}`) : entry.action}
                  />
                </TableCell>
                <TableCell>{new Date(timeOf(entry)).toLocaleString()}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <TablePagination
        component="div"
        count={rows.length}
        page={page}
        onPageChange={(_, next) => setPage(next)}
        rowsPerPage={perPage}
        rowsPerPageOptions={[10, 25, 50, 100]}
        onRowsPerPageChange={e => {
          setPerPage(Number(e.target.value));
          setPage(0);
        }}
        labelRowsPerPage={translate("ra.navigation.page_rows_per_page")}
      />
    </WatchaPage>
  );
};

export default AccountHistoryPage;
