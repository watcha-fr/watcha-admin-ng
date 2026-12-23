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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslate } from "react-admin";

import { watchaGet } from "./api";
import { defaultAvatarSx, initialOf } from "./defaultAvatar";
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
  avatar_src?: string | null;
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

export type SortField = "user_id" | "display_name" | "email" | "action" | "timestamp";

export interface Sort {
  field: SortField;
  ascending: boolean;
}

const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

// Empty values go last whatever the direction, so a sort never opens on blank cells.
export const compareEntries = (sort: Sort, textOf: (entry: AuditEntry, field: SortField) => string) => {
  const direction = sort.ascending ? 1 : -1;
  return (a: AuditEntry, b: AuditEntry) => {
    if (sort.field === "timestamp") return direction * (timeOf(a) - timeOf(b));
    const left = textOf(a, sort.field);
    const right = textOf(b, sort.field);
    if (!left || !right) return Number(!left) - Number(!right);
    return direction * collator.compare(left, right) || timeOf(b) - timeOf(a);
  };
};

const EMAIL_FETCHES = 6;

const fetchEmail = (userId: string) =>
  watchaGet<{ threepids?: AuditEntry["threepids"] }>(`/_synapse/admin/v2/users/${encodeURIComponent(userId)}`).then(
    user => user.threepids?.find(t => t.medium === "email")?.address ?? "",
    () => ""
  );

const EntryAvatar = ({ entry }: { entry: AuditEntry }) => {
  const [src, setSrc] = useState<string>();
  const mxc = entry.avatar_url || entry.avatar_src || undefined;
  useEffect(() => {
    let alive = true;
    if (mxc)
      authenticatedThumbnail(mxc).then(url => {
        if (alive) setSrc(url);
      });
    return () => {
      alive = false;
    };
  }, [mxc]);
  return (
    <Avatar
      alt={entry.display_name || entry.user_id}
      src={src}
      sx={[defaultAvatarSx(entry.user_id), { width: 32, height: 32, fontSize: 14 }]}
    >
      {initialOf(entry.display_name || entry.user_id)}
    </Avatar>
  );
};

export const AccountHistoryPage = () => {
  const translate = useTranslate();
  const { state, data, error } = useWatchaConfig<unknown>(PATH);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [sort, setSort] = useState<Sort>({ field: "timestamp", ascending: false });
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  // The log keeps no address: it is read from each account, once.
  const [emails, setEmails] = useState<Record<string, string>>({});
  const requested = useRef(new Set<string>());

  const entries = useMemo(() => latestPerUser(entriesOf(data)), [data]);
  const emailOf = useCallback((entry: AuditEntry) => emailOfEntry(entry) || emails[entry.user_id] || "", [emails]);

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const textOf = (entry: AuditEntry, field: SortField) => {
      if (field === "email") return emailOf(entry);
      if (field === "action")
        return ACTION_COLORS[entry.action] ? translate(`watcha.history.actions.${entry.action}`) : entry.action;
      if (field === "display_name") return entry.display_name ?? "";
      return entry.user_id.replace(/^@/, "");
    };
    return entries
      .filter(e => !action || e.action === action)
      .filter(
        e => !needle || [e.user_id, e.display_name, emailOf(e)].some(value => value?.toLowerCase().includes(needle))
      )
      .sort(compareEntries(sort, textOf));
  }, [entries, search, action, sort, emailOf, translate]);

  const visible = useMemo(() => rows.slice(page * perPage, (page + 1) * perPage), [rows, page, perPage]);

  useEffect(() => {
    const wanted = sort.field === "email" ? entries : visible;
    const missing = wanted.filter(e => !emailOfEntry(e) && !requested.current.has(e.user_id)).map(e => e.user_id);
    if (!missing.length) return;
    missing.forEach(id => requested.current.add(id));
    const queue = [...missing];
    const worker = async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        const userId = id;
        const email = await fetchEmail(userId);
        setEmails(known => ({ ...known, [userId]: email }));
      }
    };
    void Promise.all(Array.from({ length: Math.min(EMAIL_FETCHES, missing.length) }, worker));
  }, [sort.field, entries, visible]);

  useEffect(() => setPage(0), [search, action, sort]);

  const sortBy = (field: SortField) =>
    setSort(current =>
      current.field === field ? { field, ascending: !current.ascending } : { field, ascending: field !== "timestamp" }
    );

  const header = (field: SortField, label: string) => (
    <TableCell sortDirection={sort.field === field ? (sort.ascending ? "asc" : "desc") : false}>
      <TableSortLabel
        active={sort.field === field}
        direction={sort.field === field && !sort.ascending ? "desc" : "asc"}
        onClick={() => sortBy(field)}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );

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
            placeholder={translate("watcha.history.search_placeholder")}
            value={search}
            onChange={e => setSearch(e.target.value)}
            slotProps={{
              inputLabel: { shrink: true },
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
            {header("user_id", translate("watcha.history.fields.user_id"))}
            {header("display_name", translate("watcha.history.fields.display_name"))}
            {header("email", translate("watcha.history.fields.email"))}
            {header("action", translate("watcha.history.action"))}
            {header("timestamp", translate("watcha.history.fields.timestamp"))}
          </TableRow>
        </TableHead>
        <TableBody>
          {visible.map(entry => {
            const color = ACTION_COLORS[entry.action];
            return (
              <TableRow key={`${entry.user_id}-${entry.timestamp}`}>
                <TableCell>
                  <EntryAvatar entry={entry} />
                </TableCell>
                <TableCell>{entry.user_id}</TableCell>
                <TableCell>{entry.display_name}</TableCell>
                <TableCell>{emailOf(entry)}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={color ?? "default"}
                    label={color ? translate(`watcha.history.actions.${entry.action}`) : entry.action}
                  />
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{new Date(timeOf(entry)).toLocaleString()}</TableCell>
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
