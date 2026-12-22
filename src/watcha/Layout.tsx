// Default react-admin layout, plus the current page's title in the browser tab ("Watcha | Salons") and the Synapse version in a footer.

import { ReactNode, useEffect } from "react";
import { Layout } from "react-admin";

import { WatchaMenu } from "./Menu";
import { FOOTER_HEIGHT, SynapseVersionFooter } from "./ServerVersion";

export const APP_TITLE = "Watcha";

export const documentTitle = (page?: string | null) => {
  const name = page?.trim();
  return name && name !== APP_TITLE ? `${APP_TITLE} | ${name}` : APP_TITLE;
};

// react-admin renders every page's <Title> into #react-admin-title: follow it rather than touching each page.
const DocumentTitle = () => {
  useEffect(() => {
    const target = document.getElementById("react-admin-title");
    if (!target) return;
    const update = () => {
      document.title = documentTitle(target.textContent);
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(target, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      document.title = APP_TITLE;
    };
  }, []);
  return null;
};

export const WatchaLayout = ({ children }: { children: ReactNode }) => (
  <Layout sx={{ pb: `${FOOTER_HEIGHT}px` }} menu={WatchaMenu}>
    {children}
    <DocumentTitle />
    <SynapseVersionFooter />
  </Layout>
);
