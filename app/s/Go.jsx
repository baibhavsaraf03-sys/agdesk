"use client";
import { useEffect } from "react";

/** Sends a person on to the desk. Link-preview robots don't run scripts, so they stay and read the tags. */
export default function Go({ to }) {
  useEffect(() => { location.replace(to); }, [to]);
  return null;
}
