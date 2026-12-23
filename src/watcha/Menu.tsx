// The default menu, plus "Support" for a server with a support account and "Tickets" when Synapse relays them,
// with a badge counting the requests that moved on since the admin last opened them.

import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import { Badge } from "@mui/material";
import { useEffect } from "react";
import { Menu, useTranslate } from "react-admin";

import { useSupportUrl } from "./SupportPage";
import { isUnread, withSeen } from "./supportTickets";
import { useSeenTickets, useTickets } from "./TicketsPage";

export const WatchaMenu = () => {
  const translate = useTranslate();
  const supportUrl = useSupportUrl();
  const { data, isSuccess: hasTickets } = useTickets();
  const [seen, setSeen] = useSeenTickets();
  const tickets = data?.tickets;

  // First visit: what is already there is not news.
  useEffect(() => {
    if (tickets && seen === undefined) setSeen(withSeen({}, tickets));
  }, [tickets, seen, setSeen]);

  const movedOn = (tickets ?? []).filter(t => isUnread(t, seen)).length;
  const label = translate("watcha.tickets.menu");

  return (
    <Menu>
      <Menu.ResourceItems />
      {supportUrl && (
        <Menu.Item to="/support" primaryText={translate("watcha.support.menu")} leftIcon={<SupportAgentIcon />} />
      )}
      {hasTickets && (
        <Menu.Item
          to="/tickets"
          primaryText={label}
          aria-label={
            movedOn ? `${label} (${translate("watcha.tickets.moved_on_count", { smart_count: movedOn })})` : label
          }
          leftIcon={
            <Badge badgeContent={movedOn} color="error" max={9}>
              <ConfirmationNumberIcon />
            </Badge>
          }
        />
      )}
    </Menu>
  );
};
