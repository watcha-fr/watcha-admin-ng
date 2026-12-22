import { Typography } from "@mui/material";
import { useTranslate } from "react-admin";

/** Intitulé posé dans la barre de filtres, devant un groupe d'interrupteurs ; `source` sert seulement de clé à react-admin. */
export const FilterCaption = ({ label }: { source: string; label: string; alwaysOn?: boolean }) => {
  const translate = useTranslate();
  return (
    <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "center", mr: -1, whiteSpace: "nowrap" }}>
      {translate(label)}
    </Typography>
  );
};
