import {
  CardContent,
  FormControl,
  FormControlLabel,
  FormHelperText,
  MenuItem,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNotify, useTranslate } from "react-admin";

import { watchaPost } from "./api";
import { useWatchaConfig } from "./useWatchaConfig";
import { WatchaPage, WatchaSaveToolbar } from "./WatchaPage";

const PATH = "/_synapse/admin/v1/watcha_retention_config";
const DAY_MS = 24 * 60 * 60 * 1000;

interface RetentionConfig {
  default_max_lifetime: number | null;
  allow_room_override: boolean;
}

const PRESETS: { key: string; days: number | null }[] = [
  { key: "unlimited", days: null },
  { key: "1_month", days: 30 },
  { key: "3_months", days: 90 },
  { key: "6_months", days: 180 },
  { key: "9_months", days: 270 },
  { key: "1_year", days: 365 },
];

export const presetOf = (lifetime: number | null) => {
  if (lifetime === null) return "unlimited";
  const days = lifetime / DAY_MS;
  return PRESETS.find(p => p.days === days)?.key ?? "custom";
};

export const RetentionPage = () => {
  const translate = useTranslate();
  const notify = useNotify();
  const { state, data, error } = useWatchaConfig<RetentionConfig>(PATH);
  const [preset, setPreset] = useState("unlimited");
  const [customDays, setCustomDays] = useState("");
  const [allowOverride, setAllowOverride] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    const lifetime = data.default_max_lifetime ?? null;
    setPreset(presetOf(lifetime));
    if (lifetime !== null) setCustomDays(String(Math.round(lifetime / DAY_MS)));
    setAllowOverride(Boolean(data.allow_room_override));
  }, [data]);

  const save = async () => {
    let lifetime: number | null;
    if (preset === "custom") {
      const days = Number(customDays);
      if (!Number.isInteger(days) || days <= 0) {
        notify("watcha.retention.invalid_days", { type: "warning" });
        return;
      }
      lifetime = days * DAY_MS;
    } else {
      const days = PRESETS.find(p => p.key === preset)?.days ?? null;
      lifetime = days === null ? null : days * DAY_MS;
    }
    setSaving(true);
    try {
      await watchaPost(PATH, { default_max_lifetime: lifetime, allow_room_override: allowOverride });
      notify("watcha.saved", { type: "success" });
    } catch {
      notify("watcha.save_error", { type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <WatchaPage title="watcha.retention.title" state={state} error={error}>
      <CardContent>
        <Stack spacing={2} sx={{ maxWidth: 560 }}>
          <TextField
            select
            variant="filled"
            label={translate("watcha.retention.duration")}
            helperText={translate("watcha.retention.intro")}
            value={preset}
            onChange={e => setPreset(e.target.value)}
          >
            {[...PRESETS.map(p => p.key), "custom"].map(key => (
              <MenuItem key={key} value={key}>
                {translate(`watcha.retention.presets.${key}`)}
              </MenuItem>
            ))}
          </TextField>
          {preset === "custom" && (
            <TextField
              type="number"
              variant="filled"
              label={translate("watcha.retention.days")}
              value={customDays}
              onChange={e => setCustomDays(e.target.value)}
              slotProps={{ htmlInput: { min: 1, step: 1 } }}
            />
          )}
          <FormControl>
            <FormControlLabel
              control={<Switch checked={allowOverride} onChange={e => setAllowOverride(e.target.checked)} />}
              label={translate("watcha.retention.allow_override")}
            />
            <FormHelperText>{translate("watcha.retention.allow_override_help")}</FormHelperText>
          </FormControl>
        </Stack>
      </CardContent>
      <WatchaSaveToolbar onSave={save} saving={saving} />
    </WatchaPage>
  );
};

export default RetentionPage;
