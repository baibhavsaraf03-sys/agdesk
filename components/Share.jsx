"use client";

/**
 * Share one item to Instagram (or anywhere the phone's share sheet offers). The button opens a small
 * panel with the card from /card/share, and offers: a Story (1080×1920), a post (1080×1350), copy the
 * link, download. Instagram has no web link for posting, so the picture goes through the phone's share
 * sheet (Web Share with a file); the link is copied at the same time so it can be pasted into a link
 * sticker. On a computer the picture is downloaded instead.
 *   <ShareButton q="story=KEY" link="/?story=KEY#WIRE" name="ledge-desk-story" />
 */
import { useEffect, useState } from "react";

const SITE = "https://ledgedesk.com";

export function ShareButton({ q, link, name = "ledge-desk", label = "Share", className = "" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`shr-btn ${className}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>{label}</button>
      {open && <SharePanel q={q} link={link} name={name} onClose={() => setOpen(false)} />}
    </>
  );
}

function SharePanel({ q, link, name, onClose }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  const [canFiles, setCanFiles] = useState(false);
  const url = SITE + (link || "/");

  useEffect(() => {
    try { setCanFiles(!!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] })); } catch {}
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  async function copy(quiet) {
    try {
      await navigator.clipboard.writeText(url);
      if (!quiet) setMsg("Link copied.");
      return true;
    } catch {
      if (!quiet) setMsg(url);
      return false;
    }
  }

  async function send(fmt) {
    setBusy(fmt); setMsg("");
    try {
      const res = await fetch(`/card/share?${q}${fmt === "post" ? "&fmt=post" : ""}`);
      if (!res.ok) throw new Error("card");
      const blob = await res.blob();
      const file = new File([blob], `${name}-${fmt}.png`, { type: "image/png" });
      const copied = await copy(true);
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        setMsg(copied ? "Link copied too: in Instagram, add a link sticker and paste it." : "");
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        setMsg("Picture downloaded. Instagram posts from the phone app, so send it to your phone or open this page there." + (copied ? " The link is copied." : ""));
      }
    } catch (err) {
      if (err?.name !== "AbortError") setMsg("The card could not be made just now. Try again in a minute.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="shr-scrim" onClick={onClose}>
      <div className="shr-panel" role="dialog" aria-label="Share" onClick={(e) => e.stopPropagation()}>
        <div className="shr-head">
          <h3>Share</h3>
          <button type="button" className="shr-x" onClick={onClose} aria-label="Close">Close</button>
        </div>
        <img className="shr-prev" src={`/card/share?${q}&fmt=post`} alt="The card that will be shared" />
        <div className="shr-acts">
          <button type="button" className="btn pri" disabled={!!busy} onClick={() => send("story")}>{busy === "story" ? "Making the card…" : canFiles ? "Instagram Story" : "Download for a Story"}</button>
          <button type="button" className="btn" disabled={!!busy} onClick={() => send("post")}>{busy === "post" ? "Making the card…" : canFiles ? "Instagram post" : "Download for a post"}</button>
          <button type="button" className="btn" onClick={() => copy(false)}>Copy link</button>
        </div>
        <p className="shr-note">{msg || (canFiles ? "Pick Instagram in the list that opens. The link is copied as well, for a link sticker." : "On a phone this opens Instagram directly. Here it downloads the picture.")}</p>
      </div>
    </div>
  );
}
