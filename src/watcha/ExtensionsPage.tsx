import AddIcon from "@mui/icons-material/Add";
import {
  CardContent,
  Checkbox,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNotify, useTranslate } from "react-admin";

import { watchaPost } from "./api";
import { useWatchaConfig } from "./useWatchaConfig";
import { WatchaPage, WatchaSaveToolbar } from "./WatchaPage";

const PATH = "/_synapse/admin/v1/watcha_file_type_filter";

const KNOWN = (
  "doc docx odt rtf txt pdf xls xlsx ods csv ppt pptx odp jpg jpeg png gif bmp tiff webp " +
  "mp3 wav ogg flac mp4 avi mkv mov webm sh bat exe jar py php"
).split(" ");

export const blockedOf = (json: unknown): string[] => {
  const list = Array.isArray(json) ? json : (json as { blocked_extensions?: unknown })?.blocked_extensions;
  return Array.isArray(list) ? list.map(e => String(e).toLowerCase()) : [];
};

export const normalizeExtension = (value: string) => value.trim().toLowerCase().replace(/^\.+/, "");

export const ExtensionsPage = () => {
  const translate = useTranslate();
  const notify = useNotify();
  const { state, data, error } = useWatchaConfig<unknown>(PATH);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [extra, setExtra] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data === undefined) return;
    const list = blockedOf(data);
    setBlocked(list);
    setExtra(list.filter(e => !KNOWN.includes(e)));
  }, [data]);

  const toggle = (ext: string) =>
    setBlocked(current => (current.includes(ext) ? current.filter(e => e !== ext) : [...current, ext]));

  const add = () => {
    const ext = normalizeExtension(input);
    setInput("");
    if (!ext) return;
    if (!KNOWN.includes(ext) && !extra.includes(ext)) setExtra(current => [...current, ext]);
    setBlocked(current => (current.includes(ext) ? current : [...current, ext]));
  };

  const save = async () => {
    setSaving(true);
    try {
      await watchaPost(PATH, { blocked_extensions: blocked });
      notify("watcha.saved", { type: "success" });
    } catch {
      notify("watcha.save_error", { type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <WatchaPage title="watcha.extensions.title" state={state} error={error}>
      <CardContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {translate("watcha.extensions.help")}
        </Typography>
        <Grid container spacing={0}>
          {[...KNOWN, ...extra].map(ext => (
            <Grid key={ext} size={{ xs: 6, sm: 4, md: 3, lg: 2 }}>
              <FormControlLabel
                control={<Checkbox checked={blocked.includes(ext)} onChange={() => toggle(ext)} />}
                label={`.${ext}`}
              />
            </Grid>
          ))}
        </Grid>
        <TextField
          variant="filled"
          size="small"
          sx={{ mt: 2, width: 320 }}
          label={translate("watcha.extensions.add_placeholder")}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") add();
          }}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton edge="end" onClick={add} aria-label={translate("watcha.extensions.add")}>
                    <AddIcon />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
      </CardContent>
      <WatchaSaveToolbar onSave={save} saving={saving} />
    </WatchaPage>
  );
};

export default ExtensionsPage;
