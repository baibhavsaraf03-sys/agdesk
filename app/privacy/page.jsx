import Link from "next/link";
import { DocShell } from "@/components/Doc";
import { SITE_NAME } from "@/lib/pages";

export const metadata = {
  title: `Privacy | ${SITE_NAME}`,
  description: "What Ledge Desk keeps about you, why, who else handles it, and how to delete it.",
  alternates: { canonical: "/privacy" }
};

// The analyst uses free services in turn (lib/providers.mjs agentWriters); name the ones switched on here.
import { agentWriters } from "@/lib/providers.mjs";
const NAMES = { gemini: "Google (Gemini)", groq: "Groq", pi: "a computer run by the site's owner" };
const ANALYST = agentWriters().map((w) => NAMES[w]).join(", then ") || "No outside service";

export default function Privacy() {
  return (
    <DocShell crumbs={[{ t: "Privacy" }]}>
      <article className="doc-article">
        <p className="doc-k">Last updated 20 November 2026</p>
        <h1>Privacy</h1>
        <p className="doc-lede">
          Ledge Desk keeps as little about you as it can. Most of the site works without an account, and nothing on it
          tracks you or shows you advertising.
        </p>
      </article>

      <section className="doc-sec">
        <h2>Without an account</h2>
        <p className="doc-p">
          Nothing about you is stored by this site. Your browser keeps a few settings on your own device: light or dark
          theme, the last screen you opened, lessons you have finished, your chart layout, a watchlist, positions you type in or import on My positions, an unsent article draft, and your own analyst
          key if you add one. Clearing your browser&apos;s site data removes all of it.
        </p>
        <p className="doc-p">
          To see which parts of the site are used, it counts how many times each screen is opened each day. The count is only a
          screen name, a date and a number: no cookie, no IP address and nothing that identifies you. It is skipped if your browser
          sends Do Not Track or Global Privacy Control.
        </p>
      </section>

      <section className="doc-sec">
        <h2>With an account</h2>
        <ul className="doc-rules">
          <li><strong>Your sign-in:</strong> email address, the name your Google account supplies (if you use Google), how you sign in, and when the account was created and last used.</li>
          <li><strong>Your journal:</strong> the entries you save. Only your account can read them; the database enforces that.</li>
          <li><strong>Your alerts:</strong> the alerts you set up, the last ones sent to you, and, for each device you turn notifications on for, the address your browser&apos;s notification service gave it. Only your account can read them; turning notifications off on a device removes its address.</li>
          <li><strong>Your watchlist:</strong> the list of market symbols you choose to follow. Only your account can read it.</li>
          <li><strong>A linked broker, if you link one:</strong> an encrypted pass from SnapTrade that lets this site read (never trade) your broker accounts. Only the server can unscramble it, and only your account can reach the row. Your positions are fetched from the broker when you open My positions and are not stored. Unlinking cancels the pass at SnapTrade and deletes it here; deleting your account does the same.</li>
          <li><strong>A daily count of analyst messages</strong>, for the free usage limit. Not the messages themselves.</li>
          <li><strong>Articles you submit:</strong> the name you give, the title and text, the editor&apos;s decision and any note. Published articles are public under that name.</li>
          <li><strong>Sign-in cookies</strong> that keep you signed in. These are needed for the account to work, so there is no banner asking about them.</li>
        </ul>
        <p className="doc-p">
          Passwords are never involved. You sign in through Google, or with a one-time link sent to your email address.
        </p>
      </section>

      <section className="doc-sec">
        <h2>Who else handles it</h2>
        <ul className="doc-rules">
          <li><strong>Supabase</strong> runs the database and the sign-in system, and keeps short-lived technical logs of sign-ins.</li>
          <li><strong>Vercel</strong> hosts the site and, like any web host, records requests in its logs.</li>
          <li><strong>Google</strong>, if you choose to sign in with it. The site&apos;s typefaces are also loaded from Google Fonts.</li>
          <li><strong>An email delivery service</strong> sends the sign-in links.</li>
          <li><strong>Your browser&apos;s notification service</strong> (Google for Chrome and Android, Apple for Safari and iPhone, Mozilla for Firefox) carries alerts to devices you turned notifications on for. Each alert is encrypted so that only your device can read it. The checks themselves run on GitHub&apos;s servers.</li>
          <li><strong>SnapTrade</strong>, if you link a broker: you connect your broker in your own SnapTrade account and approve read-only access for this site. SnapTrade&apos;s own privacy policy covers what it holds.</li>
          <li><strong>{ANALYST}</strong> (the first one that answers) receives what you type to the analyst in order to write a reply. These are free services, and free tiers can keep or use what they are sent to improve their products, so do not type anything private. If you add your own Anthropic or Gemini key, your messages go only to that company. Paid plans, when offered, are answered by Anthropic. This site does not keep the conversation; it is gone when you leave the page.</li>
        </ul>
      </section>

      <section className="doc-sec">
        <h2>Why it is kept, and for how long</h2>
        <p className="doc-p">
          Only to provide what you signed up for: signing you in, keeping your journal, applying the usage limit and
          publishing the articles you send. Nothing is sold, shared for marketing or used to build a profile of you. It is
          kept until you delete your account.
        </p>
      </section>

      <section className="doc-sec">
        <h2>Deleting it</h2>
        <p className="doc-p">
          Delete your account yourself, at any time, on <Link href="/account">your account page</Link>. That removes your
          sign-in, journal, watchlist, alerts, usage count and unpublished articles straight away. You choose whether your published articles
          come down too. Copies held in backups and logs by the services above expire on their own schedules.
        </p>
        <p className="doc-p">
          If you are in the UK and unhappy with how your information is handled, you can complain to the Information
          Commissioner&apos;s Office at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk</a>.
        </p>
      </section>
    </DocShell>
  );
}
