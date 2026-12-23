// One support ticket: the conversation with the support team, a reply box, and closing or reopening it.

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DoneIcon from "@mui/icons-material/Done";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SendIcon from "@mui/icons-material/Send";
import { Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Toolbar, useNotify, useTranslate } from "react-admin";
import { Link, useParams } from "react-router-dom";

import { FileUpload, getTicket, isClosed, replyTicket, setTicketState, zammadTicketUrl } from "./supportTickets";
import { MessageEditor, useMessageEditor } from "./MessageEditor";
import { ArticleBody, FilePicker } from "./TicketAttachments";
import { errorText, formatDate, loadState, TICKETS_KEY, TicketState } from "./TicketsPage";
import { WatchaPage } from "./WatchaPage";

export const TicketPage = () => {
  const translate = useTranslate();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const { id = "" } = useParams();
  const key = [...TICKETS_KEY, id];
  const { data, isPending, error } = useQuery({ queryKey: key, queryFn: () => getTicket(id), retry: false });
  const editor = useMessageEditor();
  const [files, setFiles] = useState<FileUpload[]>([]);
  const [busy, setBusy] = useState(false);
  const ticket = data?.ticket;

  // Opening the ticket marks the support's answer as seen for every admin: the menu badge follows.
  useEffect(() => {
    if (data) void queryClient.invalidateQueries({ queryKey: TICKETS_KEY, exact: true });
  }, [data, queryClient]);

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
    const { text, images } = editor.read();
    if (await run(() => replyTicket(id, text, [...images, ...files]), "watcha.tickets.replied")) {
      editor.clear();
      setFiles([]);
    }
  };

  const title = ticket ? `#${ticket.number} · ${ticket.title}` : "watcha.tickets.title";

  return (
    <WatchaPage
      title={title}
      state={loadState(isPending, error)}
      error={errorText(error, translate)}
      filters={
        <>
          <Button component={Link} to="/support" startIcon={<ArrowBackIcon />}>
            {translate("watcha.tickets.back")}
          </Button>
          {ticket && (
            <>
              <TicketState state={ticket.state} />
              <Typography variant="body2" color="text.secondary">
                {translate("watcha.tickets.opened_on", { date: formatDate(ticket.created_at) })}
              </Typography>
            </>
          )}
        </>
      }
      actions={
        ticket &&
        data && (
          <>
            <Button
              disabled={busy}
              startIcon={isClosed(ticket.state) ? <LockOpenIcon /> : <DoneIcon />}
              onClick={() =>
                isClosed(ticket.state)
                  ? run(() => setTicketState(id, "open"), "watcha.tickets.reopened")
                  : run(() => setTicketState(id, "closed"), "watcha.tickets.closed")
              }
            >
              {translate(isClosed(ticket.state) ? "watcha.tickets.reopen" : "watcha.tickets.close")}
            </Button>
            <Button
              href={zammadTicketUrl(data.url, ticket.id)}
              target="_blank"
              rel="noopener noreferrer"
              startIcon={<OpenInNewIcon />}
            >
              {translate("watcha.tickets.open_in_zammad")}
            </Button>
          </>
        )
      }
    >
      {ticket && data && (
        <>
          <CardContent>
            <Stack spacing={2} sx={{ maxWidth: 960 }}>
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
                        <ArticleBody ticketId={id} article={article} />
                      </CardContent>
                    </Card>
                  </Box>
                );
              })}
              <MessageEditor
                editor={editor}
                label={translate("watcha.tickets.reply")}
                helperText={isClosed(ticket.state) ? translate("watcha.tickets.reply_reopens") : undefined}
                disabled={busy}
                files={files}
                setFiles={setFiles}
              />
              <FilePicker files={files} setFiles={setFiles} disabled={busy} others={() => editor.read().images} />
            </Stack>
          </CardContent>
          <Toolbar>
            <Button variant="contained" startIcon={<SendIcon />} onClick={send} disabled={busy || editor.empty}>
              {translate("watcha.tickets.send")}
            </Button>
          </Toolbar>
        </>
      )}
    </WatchaPage>
  );
};

export default TicketPage;
