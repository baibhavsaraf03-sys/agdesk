"use client";
import { useState } from "react";
import Link from "next/link";

const flat = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function CountryFind({ list }) {
  const [q, setQ] = useState("");
  const hit = list.filter((c) => flat(c.name).includes(flat(q.trim())));
  return (
    <>
      <label htmlFor="cq">Find a country</label>
      <input id="cq" className="find" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nepal" autoComplete="off" />
      <div className="names" style={{ marginTop: 28 }}>{hit.map((c) => <Link key={c.slug} prefetch={false} href={`/countries/${c.slug}`}>{c.name}</Link>)}</div>
      {!hit.length && <p>No country by that name. Richer countries, such as the UK and the US, aren&apos;t in these figures.</p>}
    </>
  );
}
