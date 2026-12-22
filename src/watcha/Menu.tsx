// The default menu, plus "Support" when the server has a Zammad tenant.

import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import { Menu, useTranslate } from "react-admin";

import { useSupportUrl } from "./SupportPage";

export const WatchaMenu = () => {
  const translate = useTranslate();
  const supportUrl = useSupportUrl();
  return (
    <Menu>
      <Menu.ResourceItems />
      {supportUrl && (
        <Menu.Item to="/support" primaryText={translate("watcha.support.menu")} leftIcon={<SupportAgentIcon />} />
      )}
    </Menu>
  );
};
