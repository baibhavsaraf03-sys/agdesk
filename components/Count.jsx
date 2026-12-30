"use client";
import { useEffect } from "react";
import { browserClient, supabaseConfigured } from "@/lib/supabase-browser";

/** Adds one to a page's daily count, once per tab session: same rules as the desk (no identifier, Do Not Track honoured). */
export default function Count({ code }) {
  useEffect(() => {
    if (!supabaseConfigured || !code) return;
    try {
      if (navigator.doNotTrack === "1" || window.globalPrivacyControl || navigator.webdriver) return;
      if (/HeadlessChrome|bot|crawl|spider|vercel/i.test(navigator.userAgent) || localStorage.getItem("agdesk.nocount") === "1") return;
      const seen = JSON.parse(sessionStorage.getItem("agdesk.counted") || "[]");
      if (seen.includes(code)) return;
      sessionStorage.setItem("agdesk.counted", JSON.stringify([...seen, code]));
      browserClient()?.rpc("count_visit", { p_screen: code }).then(() => {}, () => {});
    } catch {}
  }, [code]);
  return null;
}
