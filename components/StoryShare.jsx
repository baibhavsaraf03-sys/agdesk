"use client";
import { useState } from "react";

/** Share a story: the phone's share sheet where there is one, otherwise copy the link. */
export default function StoryShare({ url, title }) {
  const [msg, setMsg] = useState("");
  async function go() {
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url); setMsg("Link copied");
    } catch (e) { if (e?.name !== "AbortError") setMsg(url); }
  }
  return <button type="button" onClick={go}>{msg || "Share this story"}</button>;
}
