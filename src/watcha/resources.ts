import BlockIcon from "@mui/icons-material/Block";
import DashboardIcon from "@mui/icons-material/Dashboard";
import InsightsIcon from "@mui/icons-material/Insights";
import HistoryIcon from "@mui/icons-material/History";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import { ResourceProps } from "react-admin";

import AccountHistoryPage from "./AccountHistoryPage";
import DashboardChartsPage from "./DashboardChartsPage";
import DashboardKioskPage from "./DashboardKioskPage";
import DashboardPage from "./DashboardPage";
import ExtensionsPage from "./ExtensionsPage";
import RetentionPage from "./RetentionPage";

// Watcha pages, in the menu after the rooms; their names match the old admin-dev routes.
export const watchaResources: ResourceProps[] = [
  { name: "dashboard", list: DashboardPage, icon: QueryStatsIcon },
  { name: "dashboard_kiosk", list: DashboardKioskPage, icon: DashboardIcon },
  { name: "dashboard_charts", list: DashboardChartsPage, icon: InsightsIcon },
  { name: "security", list: ExtensionsPage, icon: BlockIcon },
  { name: "account_history", list: AccountHistoryPage, icon: ManageAccountsIcon },
  { name: "message_retention", list: RetentionPage, icon: HistoryIcon },
];
