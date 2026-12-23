// One support ticket: the conversation with the support team, a reply box, and closing or reopening it.

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { Box, Button, Card, CardContent, Chip, Stack, TextField, Typography } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useNotify, useTranslate } from "react-admin";
import { Link, useParams } from "react-router-dom";

import {
  articleText,
  getTicket,
  isClosed,
  replyTicket,
  setTicketState,
  withSeen,
  zammadTicketUrl,
} from "./supportTickets";
import { errorText, formatDate, loadState, TICKETS_KEY, TicketState, useSeenTickets } from "./TicketsPage";
import { WatchaPage } from "./WatchaPage";

export const TicketPage = () => {
  const translate = useTranslate();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const { id = "" } = useParams();
  const key = [...TICKETS_KEY, id];
  const { data, isPending, error } = useQuery({ queryKey: key, queryFn: () => getTicket(id), retry: false });
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const ticket = data?.ticket;
  const [seen, setSeen] = useSeenTickets();

  useEffect(() => {
    if (ticket && seen?.[ticket.id] !== ticket.updated_at) setSeen(withSeen(seen, [ticket]));
  }, [ticket, seen, setSeen]);

  const run = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: TICKETS_KEY });
      notify(done, { type: "success" });
      return true;
    } catch (e) {
      notify(errorText(e, translate), { type: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (await run(() => replyTicket(id, reply.trim()), "watcha.tickets.replied")) setReply("");
  };

  const title = ticket ? `#${ticket.number} · ${ticket.title}` : "watcha.tickets.title";

  return (
    <WatchaPage title={title} state={loadState(isPending, error)} error={errorText(error, translate)}>
      {ticket && data && (
        <Stack spacing={2} sx={{ maxWidth: 960 }}>
          <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            <Button component={Link} to="/tickets" startIcon={<ArrowBackIcon />}>
              {translate("watcha.tickets.back")}
            </Button>
            <TicketState state={ticket.state} />
            <Typography variant="body2" color="text.secondary">
              {translate("watcha.tickets.opened_on", { date: formatDate(ticket.created_at) })}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Button
              href={zammadTicketUrl(data.url, ticket.id)}
              target="_blank"
              rel="noopener noreferrer"
              endIcon={<OpenInNewIcon />}
            >
              {translate("watcha.tickets.open_in_zammad")}
            </Button>
            <Button
              variant="outlined"
              disabled={busy}
              onClick={() =>
                isClosed(ticket.state)
                  ? run(() => setTicketState(id, "open"), "watcha.tickets.reopened")
                  : run(() => setTicketState(id, "closed"), "watcha.tickets.closed")
              }
            >
              {translate(isClosed(ticket.state) ? "watcha.tickets.reopen" : "watcha.tickets.close")}
            </Button>
          </Stack>

          {data.articles.map(article => {
            const fromSupport = article.sender !== "Customer";
            return (
              <Box key={article.id} sx={{ pl: fromSupport ? 0 : { sm: 6 }, pr: fromSupport ? { sm: 6 } : 0 }}>
                <Card
                  variant="outlined"
                  sx={{ borderLeft: 4, borderLeftColor: fromSupport ? "primary.main" : "divider" }}
                >
                  <CardContent>
                    <Stack direction="row" sx={{ mb: 1, justifyContent: "space-between", gap: 1 }}>
                      <Typography variant="subtitle2">
                        {fromSupport
                          ? article.from || translate("watcha.tickets.support_team")
                          : translate("watcha.tickets.you")}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(article.created_at)}
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                      {articleText(article)}
                    </Typography>
                    {article.attachments.length > 0 && (
                      <Stack direction="row" sx={{ mt: 1, flexWrap: "wrap", gap: 1 }}>
                        {article.attachments.map(a => (
                          <Chip
                            key={a.filename}
                            size="small"
                            variant="outlined"
                            icon={<AttachFileIcon />}
                            label={a.filename}
                            title={translate("watcha.tickets.attachment_in_zammad")}
                          />
                        ))}
                      </Stack>
                    )}
                  </CardContent>
                </Card>
              </Box>
            );
          })}

          <TextField
            label={translate("watcha.tickets.reply")}
            helperText={isClosed(ticket.state) ? translate("watcha.tickets.reply_reopens") : undefined}
            value={reply}
            onChange={e => setReply(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 10000 } }}
            multiline
            minRows={4}
          />
          <Box>
            <Button variant="contained" onClick={send} disabled={busy || !reply.trim()}>
              {translate("watcha.tickets.send")}
            </Button>
          </Box>
        </Stack>
      )}
    </WatchaPage>
  );
};

export default TicketPage;
