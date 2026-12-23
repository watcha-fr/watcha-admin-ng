// Message of a support request, written with its screenshots in their place: plain text and images only.

import { Box, Typography } from "@mui/material";
import { ClipboardEvent, DragEvent, KeyboardEvent, useRef, useState } from "react";
import { useNotify, useTranslate } from "react-admin";

import { FileUpload, IMAGE_MARK, INLINE_TYPES, captureName, filesProblem, readFile } from "./supportTickets";

const BLOCKS = new Set(["DIV", "P", "LI", "BLOCKQUOTE", "H1", "H2", "H3", "H4", "TR"]);

// The text of the editor, each image replaced by a mark, and its images in the same order.
export const editorMessage = (root: Node, images: Map<string, FileUpload>) => {
  let text = "";
  const found: FileUpload[] = [];
  const walk = (node: Node) =>
    node.childNodes.forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        text += (child.textContent ?? "").replace(/\u00a0/g, " ").replaceAll(IMAGE_MARK, "");
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const element = child as HTMLElement;
      if (element.nodeName === "BR") text += "\n";
      else if (element.nodeName === "IMG") {
        const image = images.get(element.dataset.image ?? "");
        if (image) {
          text += IMAGE_MARK;
          found.push({ ...image, inline: true });
        }
      } else {
        if (BLOCKS.has(element.nodeName) && text && !text.endsWith("\n")) text += "\n";
        walk(element);
      }
    });
  walk(root);
  return { text: text.replace(/\n{3,}/g, "\n\n").trim(), images: found };
};

export const useMessageEditor = () => {
  const ref = useRef<HTMLDivElement>(null);
  const images = useRef(new Map<string, FileUpload>());
  const [empty, setEmpty] = useState(true);
  const read = () => (ref.current ? editorMessage(ref.current, images.current) : { text: "", images: [] });
  const update = () => {
    const { text, images: found } = read();
    setEmpty(!text.replaceAll(IMAGE_MARK, "").trim() && found.length === 0);
  };
  const clear = () => {
    if (ref.current) ref.current.innerHTML = "";
    images.current.clear();
    setEmpty(true);
  };
  return { ref, images, empty, read, update, clear };
};

export type MessageEditorState = ReturnType<typeof useMessageEditor>;

export const MessageEditor = ({
  editor,
  label,
  helperText,
  minRows = 4,
  disabled,
  files,
  setFiles,
}: {
  editor: MessageEditorState;
  label: string;
  helperText?: string;
  minRows?: number;
  disabled?: boolean;
  // Attachments under the message: a pasted file that cannot sit in the text goes there.
  files: FileUpload[];
  setFiles: (files: FileUpload[]) => void;
}) => {
  const translate = useTranslate();
  const notify = useNotify();
  const counter = useRef(0);

  const insertImage = (image: FileUpload) => {
    const root = editor.ref.current;
    if (!root) return;
    const key = String(++counter.current);
    editor.images.current.set(key, image);
    const img = document.createElement("img");
    img.src = `data:${image.mime_type};base64,${image.data}`;
    img.alt = image.filename;
    img.dataset.image = key;
    const selection = window.getSelection();
    let range = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (!range || !root.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(root);
      range.collapse(false);
    }
    range.deleteContents();
    range.insertNode(img);
    range.setStartAfter(img);
    range.collapse(true);
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const addFiles = async (added: File[]) => {
    const problem = filesProblem([...files, ...editor.read().images], added);
    if (problem) {
      notify(problem, { type: "warning" });
      return;
    }
    const read = await Promise.all(
      added.map((file, i) =>
        readFile(file, file.name && file.name !== "image.png" ? file.name : captureName(file.type, i))
      )
    );
    read.filter(file => INLINE_TYPES.includes(file.mime_type)).forEach(insertImage);
    const others = read.filter(file => !INLINE_TYPES.includes(file.mime_type));
    if (others.length) setFiles([...files, ...others]);
    editor.update();
  };

  const onPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    const pasted = Array.from(event.clipboardData.files);
    if (pasted.length) void addFiles(pasted);
    else document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    const dropped = Array.from(event.dataTransfer.files);
    const at = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    if (at) {
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(at);
    }
    if (dropped.length) void addFiles(dropped);
    else document.execCommand("insertText", false, event.dataTransfer.getData("text/plain"));
  };

  // A line break rather than a new block, so that the text keeps its lines as typed.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      document.execCommand("insertLineBreak");
    }
  };

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" component="label" sx={{ display: "block", mb: 0.5 }}>
        {label}
      </Typography>
      <Box
        ref={editor.ref}
        contentEditable={!disabled}
        role="textbox"
        aria-multiline
        aria-label={label}
        data-placeholder={translate("watcha.tickets.editor_placeholder")}
        suppressContentEditableWarning
        onInput={editor.update}
        onPaste={onPaste}
        onDrop={onDrop}
        onKeyDown={onKeyDown}
        sx={{
          minHeight: `${minRows * 1.5 + 2}em`,
          maxHeight: "60vh",
          overflowY: "auto",
          px: 1.75,
          py: 1.5,
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          typography: "body1",
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          outline: "none",
          opacity: disabled ? 0.6 : 1,
          "&:hover": { borderColor: "text.primary" },
          "&:focus": {
            borderColor: "primary.main",
            boxShadow: theme => `inset 0 0 0 1px ${theme.palette.primary.main}`,
          },
          "&:empty::before": { content: "attr(data-placeholder)", color: "text.disabled", pointerEvents: "none" },
          "& img": {
            display: "block",
            maxWidth: "100%",
            maxHeight: 320,
            my: 1,
            borderRadius: 1,
            border: 1,
            borderColor: "divider",
          },
        }}
      />
      {helperText && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5, mx: 1.75 }}>
          {helperText}
        </Typography>
      )}
    </Box>
  );
};
