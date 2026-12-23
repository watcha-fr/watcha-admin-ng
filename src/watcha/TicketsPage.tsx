// Support tickets of the server, read and written through Synapse (option 2, next to the "Support" page).

import AddIcon from "@mui/icons-material/Add";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { HttpError, useNotify, useStore, useTranslate } from "react-admin";
import { useNavigate } from "react-router-dom";

import { isModuleMissing, LoadState } from "./api";
import {
  createTicket,
  FileUpload,
  isUnread,
  listTickets,
  SeenTickets,
  seenStoreKey,
  stateColor,
  stateKey,
} from "./supportTickets";
import { FilePicker, useAddFiles } from "./TicketAttachments";
import { currentSupportUrl } from "./support";
import { WatchaPage } from "./WatchaPage";

export const TICKETS_KEY = ["watcha-support-tickets"];

export const useTickets = () =>
  useQuery({
    queryKey: TICKETS_KEY,
    queryFn: listTickets,
    retry: false,
    staleTime: 60_000,
    refetchInterval: 120_000,
  });

export const useSeenTickets = () =>
  useStore<SeenTickets | undefined>(seenStoreKey(localStorage.getItem("user_id")), undefined);

export const loadState = (isPending: boolean, error: unknown): LoadState => {
  if (isPending) return "loading";
  if (!error) return "ready";
  return isModuleMissing(error) ? "missing" : "error";
};

export const errorText = (error: unknown, translate: (key: string) => string) =>
  error instanceof HttpError && error.status === 502
    ? translate("watcha.tickets.zammad_error")
    : String((error as Error)?.message ?? error);

export const formatDate = (value: string | null | undefined) => (value ? new Date(value).toLocaleString() : "");

export const TicketState = ({ state }: { state: string }) => {
  const translate = useTranslate();
  return (
    <Chip
      size="small"
      color={stateColor(state)}
      label={translate(`watcha.tickets.states.${stateKey(state)}`, { _: state })}
    />
  );
};

const NewTicketDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const translate = useTranslate();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<FileUpload[]>([]);
  const { onPaste } = useAddFiles(files, setFiles);
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      const ticket = await createTicket(title.trim(), body.trim(), files);
      await queryClient.invalidateQueries({ queryKey: TICKETS_KEY });
      notify("watcha.tickets.created", { type: "success", messageArgs: { number: ticket.number } });
      setTitle("");
      setBody("");
      setFiles([]);
      onClose();
      navigate(`/support/${ticket.id}`);
    } catch (e) {
      notify(errorText(e, translate), { type: "error" });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onClose={sending ? undefined : onClose} fullWidth maxWidth="md">
      <DialogTitle>{translate("watcha.tickets.new")}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label={translate("watcha.tickets.subject")}
            value={title}
            onChange={e => setTitle(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 200 } }}
            autoFocus
            required
          />
          <TextField
            label={translate("watcha.tickets.message")}
            helperText={translate("watcha.tickets.message_help")}
            value={body}
            onChange={e => setBody(e.target.value)}
            onPaste={onPaste}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
            multiline
            minRows={6}
            required
          />
          <FilePicker files={files} setFiles={setFiles} disabled={sending} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={sending}>
          {translate("ra.action.cancel")}
        </Button>
        <Button variant="contained" onClick={send} disabled={sending || !title.trim() || !body.trim()}>
          {translate("watcha.tickets.send")}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const TicketsPage = () => {
  const translate = useTranslate();
  const navigate = useNavigate();
  const { data, isPending, error } = useTickets();
  const [seen] = useSeenTickets();
  const [creating, setCreating] = useState(false);
  const tickets = data?.tickets ?? [];
  const portal = currentSupportUrl() ?? (data ? `${data.url}/#login` : undefined);
  // A server whose Synapse does not relay the requests yet still gets the portal.
  const portalOnly = Boolean(portal) && isModuleMissing(error);

  return (
    <WatchaPage
      title="watcha.tickets.title"
      state={portalOnly ? "ready" : loadState(isPending, error)}
      error={errorText(error, translate)}
      actions={
        portal && (
          <Button href={portal} target="_blank" rel="noopener noreferrer" endIcon={<OpenInNewIcon />}>
            {translate("watcha.tickets.portal")}
          </Button>
        )
      }
    >
      <Stack direction="row" sx={{ mb: 2, alignItems: "center", justifyContent: "space-between", gap: 2 }}>
        <Typography variant="body2" color="text.secondary">
          {translate(portalOnly ? "watcha.tickets.portal_only" : "watcha.tickets.description")}
        </Typography>
        <Stack direction="row" sx={{ gap: 1, flexShrink: 0 }}>
          {!portalOnly && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
              {translate("watcha.tickets.new")}
            </Button>
          )}
        </Stack>
      </Stack>
      {portalOnly ? null : tickets.length === 0 ? (
        <Alert severity="info">{translate("watcha.tickets.empty")}</Alert>
      ) : (
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{translate("watcha.tickets.number")}</TableCell>
                <TableCell>{translate("watcha.tickets.subject")}</TableCell>
                <TableCell>{translate("watcha.tickets.state")}</TableCell>
                <TableCell>{translate("watcha.tickets.created_at")}</TableCell>
                <TableCell>{translate("watcha.tickets.updated_at")}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tickets.map(ticket => (
                <TableRow
                  key={ticket.id}
                  hover
                  onClick={() => navigate(`/support/${ticket.id}`)}
                  sx={{ cursor: "pointer" }}
                >
                  <TableCell>{ticket.number}</TableCell>
                  <TableCell sx={{ fontWeight: isUnread(ticket, seen) ? 700 : 400 }}>
                    {isUnread(ticket, seen) && (
                      <Box
                        component="span"
                        title={translate("watcha.tickets.moved_on")}
                        sx={{
                          display: "inline-block",
                          width: 8,
                          height: 8,
                          mr: 1,
                          borderRadius: "50%",
                          bgcolor: "error.main",
                          verticalAlign: "middle",
                        }}
                      />
                    )}
                    {ticket.title}
                  </TableCell>
                  <TableCell>
                    <TicketState state={ticket.state} />
                  </TableCell>
                  <TableCell>{formatDate(ticket.created_at)}</TableCell>
                  <TableCell>{formatDate(ticket.updated_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
      <NewTicketDialog open={creating} onClose={() => setCreating(false)} />
    </WatchaPage>
  );
};

export default TicketsPage;
