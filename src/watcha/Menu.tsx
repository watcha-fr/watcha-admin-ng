// The default menu, plus "Support" when the server relays support requests or has a support account,
// with a badge counting the requests the support answered and that await this server.

import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import { Badge } from "@mui/material";
import { Menu, useTranslate } from "react-admin";

import { currentSupportUrl } from "./support";
import { awaitsReply } from "./supportTickets";
import { useTickets } from "./TicketsPage";

export const WatchaMenu = () => {
  const translate = useTranslate();
  const { data, isSuccess: hasTickets } = useTickets();
  const tickets = data?.tickets;

  const movedOn = (tickets ?? []).filter(awaitsReply).length;
  const label = translate("watcha.tickets.menu");

  return (
    <Menu>
      <Menu.ResourceItems />
      {(hasTickets || currentSupportUrl()) && (
        <Menu.Item
          to="/support"
          primaryText={label}
          aria-label={
            movedOn ? `${label} (${translate("watcha.tickets.moved_on_count", { smart_count: movedOn })})` : label
          }
          leftIcon={
            <Badge badgeContent={movedOn} color="error" max={9}>
              <SupportAgentIcon />
            </Badge>
          }
        />
      )}
    </Menu>
  );
};
