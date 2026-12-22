import BlockIcon from "@mui/icons-material/Block";
import HistoryIcon from "@mui/icons-material/History";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import { ResourceProps } from "react-admin";

import AccountHistoryPage from "./AccountHistoryPage";
import DashboardChartsPage from "./DashboardChartsPage";
import ExtensionsPage from "./ExtensionsPage";
import RetentionPage from "./RetentionPage";

// Watcha pages, in the menu after the rooms; their names match the old admin-dev routes.
export const watchaResources: ResourceProps[] = [
  { name: "dashboard", list: DashboardChartsPage, icon: QueryStatsIcon },
  { name: "security", list: ExtensionsPage, icon: BlockIcon },
  { name: "account_history", list: AccountHistoryPage, icon: ManageAccountsIcon },
  { name: "message_retention", list: RetentionPage, icon: HistoryIcon },
];
