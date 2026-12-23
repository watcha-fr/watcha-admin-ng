// Files of a support request: choosing or pasting them before sending, and showing those of the conversation.

import AttachFileIcon from "@mui/icons-material/AttachFile";
import { Box, Button, Chip, Dialog, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNotify, useTranslate } from "react-admin";

import {
  ACCEPTED_TYPES,
  Article,
  articleParts,
  Attachment,
  captureName,
  FileUpload,
  filesProblem,
  getAttachment,
  isImage,
  readFile,
} from "./supportTickets";

const sizeLabel = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} Ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`;

// Adds files to the chosen ones, after checking them against all those of the message (others: the images
// placed in its text); pasted screenshots get a readable name.
export const useAddFiles = (
  files: FileUpload[],
  setFiles: (files: FileUpload[]) => void,
  others: () => { size: number }[] = () => []
) => {
  const notify = useNotify();
  const add = async (added: File[], pasted = false) => {
    if (added.length === 0) return;
    const problem = filesProblem([...files, ...others()], added);
    if (problem) {
      notify(problem, { type: "warning" });
      return;
    }
    const read = await Promise.all(
      added.map((file, i) => readFile(file, pasted ? captureName(file.type, added.length > 1 ? i : 0) : undefined))
    );
    setFiles([...files, ...read]);
  };
  return { add };
};

export const FilePicker = ({
  files,
  setFiles,
  disabled,
  others,
}: {
  files: FileUpload[];
  setFiles: (files: FileUpload[]) => void;
  disabled?: boolean;
  others?: () => { size: number }[];
}) => {
  const translate = useTranslate();
  const input = useRef<HTMLInputElement>(null);
  const { add } = useAddFiles(files, setFiles, others);
  return (
    <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}>
      <input
        ref={input}
        type="file"
        hidden
        multiple
        accept={ACCEPTED_TYPES.join(",")}
        onChange={e => {
          void add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <Button size="small" startIcon={<AttachFileIcon />} onClick={() => input.current?.click()} disabled={disabled}>
        {translate("watcha.tickets.files.add")}
      </Button>
      {files.map((file, i) => (
        <Chip
          key={`${file.filename}-${i}`}
          size="small"
          label={`${file.filename} (${sizeLabel(file.size)})`}
          onDelete={disabled ? undefined : () => setFiles(files.filter((_, j) => j !== i))}
        />
      ))}
      {files.length === 0 && (
        <Typography variant="caption" color="text.secondary">
          {translate("watcha.tickets.files.hint")}
        </Typography>
      )}
    </Stack>
  );
};

const useAttachmentUrl = (ticketId: string, articleId: number, attachment: Attachment, enabled: boolean) => {
  const { data } = useQuery({
    queryKey: ["watcha-support-attachment", ticketId, articleId, attachment.id],
    queryFn: () => getAttachment(ticketId, articleId, attachment.id),
    enabled,
    staleTime: Infinity,
    retry: false,
  });
  const url = useMemo(() => (data ? URL.createObjectURL(data.blob) : undefined), [data]);
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);
  return url;
};

// Shown at a readable size in the conversation; a click enlarges it over the page.
const ImageAttachment = ({
  ticketId,
  articleId,
  attachment,
}: {
  ticketId: string;
  articleId: number;
  attachment: Attachment;
}) => {
  const translate = useTranslate();
  const url = useAttachmentUrl(ticketId, articleId, attachment, true);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={() => setOpen(true)}
        disabled={!url}
        title={translate("watcha.tickets.files.enlarge")}
        sx={{
          display: "block",
          p: 0,
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          overflow: "hidden",
          background: "none",
          cursor: url ? "zoom-in" : "default",
          maxWidth: "100%",
        }}
      >
        {url ? (
          <Box
            component="img"
            src={url}
            alt={attachment.filename}
            sx={{ display: "block", maxWidth: "100%", maxHeight: 420 }}
          />
        ) : (
          <Box sx={{ width: 240, height: 140 }} />
        )}
      </Box>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth={false}
        slotProps={{ paper: { sx: { m: 2, background: "none", boxShadow: "none" } } }}
      >
        <Box
          component="img"
          src={url}
          alt={attachment.filename}
          onClick={() => setOpen(false)}
          sx={{
            display: "block",
            maxWidth: "calc(100vw - 64px)",
            maxHeight: "calc(100vh - 64px)",
            cursor: "zoom-out",
          }}
        />
      </Dialog>
    </>
  );
};

const FileAttachment = ({
  ticketId,
  articleId,
  attachment,
}: {
  ticketId: string;
  articleId: number;
  attachment: Attachment;
}) => {
  const notify = useNotify();
  const download = async () => {
    try {
      const { filename, blob } = await getAttachment(ticketId, articleId, attachment.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      notify("watcha.tickets.zammad_error", { type: "error" });
    }
  };
  return (
    <Chip
      size="small"
      variant="outlined"
      icon={<AttachFileIcon />}
      label={`${attachment.filename} (${sizeLabel(Number(attachment.size) || 0)})`}
      onClick={download}
    />
  );
};

export const ArticleAttachments = ({
  ticketId,
  articleId,
  attachments,
}: {
  ticketId: string;
  articleId: number;
  attachments: Attachment[];
}) =>
  attachments.length === 0 ? null : (
    <Stack direction="row" sx={{ mt: 1.5, flexWrap: "wrap", gap: 1.5, alignItems: "flex-start" }}>
      {attachments.map((a, i) =>
        a.id === undefined ? (
          <Chip key={i} size="small" variant="outlined" icon={<AttachFileIcon />} label={a.filename} />
        ) : isImage(a.mime_type) ? (
          <ImageAttachment key={a.id} ticketId={ticketId} articleId={articleId} attachment={a} />
        ) : (
          <FileAttachment key={a.id} ticketId={ticketId} articleId={articleId} attachment={a} />
        )
      )}
    </Stack>
  );

// A message of the conversation: its text with the images in their place, then its attachments.
export const ArticleBody = ({ ticketId, article }: { ticketId: string; article: Article }) => {
  const parts = articleParts(article);
  const byId = new Map(article.attachments.map(a => [a.id, a]));
  const placed = new Set(parts.flatMap(part => ("image" in part ? [part.image] : [])));
  return (
    <>
      <Stack spacing={1.5} sx={{ alignItems: "flex-start" }}>
        {parts.map((part, i) => {
          if ("text" in part)
            return (
              <Typography
                key={i}
                variant="body2"
                sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", alignSelf: "stretch" }}
              >
                {part.text}
              </Typography>
            );
          const attachment = byId.get(part.image);
          return attachment ? (
            <ImageAttachment key={i} ticketId={ticketId} articleId={article.id} attachment={attachment} />
          ) : null;
        })}
      </Stack>
      <ArticleAttachments
        ticketId={ticketId}
        articleId={article.id}
        attachments={article.attachments.filter(a => !placed.has(a.id))}
      />
    </>
  );
};
