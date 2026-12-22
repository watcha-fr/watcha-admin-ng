// The default menu, plus "Support" when the server has a Zammad tenant and "Tickets" when Synapse relays them.

import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import { Menu, useTranslate } from "react-admin";

import { useSupportUrl } from "./SupportPage";
import { useTickets } from "./TicketsPage";

export const WatchaMenu = () => {
  const translate = useTranslate();
  const supportUrl = useSupportUrl();
  const { isSuccess: hasTickets } = useTickets();
  return (
    <Menu>
      <Menu.ResourceItems />
      {supportUrl && (
        <Menu.Item to="/support" primaryText={translate("watcha.support.menu")} leftIcon={<SupportAgentIcon />} />
      )}
      {hasTickets && (
        <Menu.Item
          to="/support/tickets"
          primaryText={translate("watcha.tickets.menu")}
          leftIcon={<ConfirmationNumberIcon />}
        />
      )}
    </Menu>
  );
};
