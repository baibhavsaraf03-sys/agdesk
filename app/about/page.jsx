import Link from "next/link";
import { DocShell } from "@/components/Doc";
import { SITE_NAME } from "@/lib/pages";

export const metadata = {
  title: `About ${SITE_NAME}`,
  description: "Who made Ledge Desk, why it exists, and which parts are written by AI.",
  alternates: { canonical: "/about" }
};

// The opening paragraph is in the owner's voice (25 Nov); the rest is neutral (2 Jan 2027) until he rewrites it himself.
export default function About() {
  return (
    <DocShell crumbs={[{ t: "About" }]}>
      <article className="doc-article doc-body">
        <h1>About Ledge Desk</h1>
        <p className="doc-lede">
          I'm Baibhav. I'm doing an MLitt in Global Social and Political Thought at the University of St Andrews, and
          most of my writing is about sovereign debt: what happens when countries can't pay, and the funds that buy
          their bonds cheap and sue for the full amount.
        </p>

        <h2>What it is</h2>
        <p>
          Ledge Desk tracks countries that can't pay their debts: who they owe, what has been agreed, and who is still
          holding out. It covers ten restructurings, the debts of 120 countries, and{" "}
          <Link href="/debt/nepal">Nepal's debt</Link>, lender by lender. It is free and has no sponsors.
        </p>
        <p>
          The <Link href="/desk">Markets</Link> section is the site's older half: official rates, charts, world news, an
          economic calendar and lessons for people starting out. <Link href="/desk#DOOM">Doomsday</Link> there is an opinion
          piece about the AI boom, set against the best case that it is wrong.
        </p>
        <h2>How it is made</h2>
        <p>
          <Link href="/method">The method page</Link> says where every figure comes from, how cases are checked and what AI
          does. If you find a mistake, it says how to report it.
        </p>

        <p className="about-sign">Baibhav, St Andrews</p>
      </article>
    </DocShell>
  );
}
