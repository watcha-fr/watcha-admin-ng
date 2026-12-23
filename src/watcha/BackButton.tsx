import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { IconButton, Tooltip } from "@mui/material";
import { useTranslate } from "ra-core";
import { Link } from "react-admin";

// A back arrow at the top left of a page, pushed left inside a TopToolbar.
export const BackButton = ({ to }: { to: string }) => {
  const translate = useTranslate();
  const label = translate("ra.action.back");
  return (
    <Tooltip title={label}>
      <IconButton component={Link} to={to} aria-label={label} color="primary" sx={{ mr: "auto" }}>
        <ArrowBackIcon />
      </IconButton>
    </Tooltip>
  );
};
