import Link from "next/link";
import { DocShell } from "@/components/Doc";
import { SubmitForm, WithdrawButton } from "@/components/ArticleForms";
import { SignIn } from "@/components/Account";
import { SITE_NAME } from "@/lib/pages";
import { STATUS_LABEL } from "@/lib/article-rules";
import { viewer, listMine, longDate } from "@/lib/articles";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Submissions | ${SITE_NAME}`,
  description: "Article submissions to Ledge Desk are closed.",
  robots: { index: false },
  alternates: { canonical: "/articles/submit" }
};

export default async function Submit() {
  const { supabase, user, editor } = await viewer();
  const mine = user ? await listMine(supabase, user.id) : [];
  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || "";

  return (
    <DocShell crumbs={[{ t: "Articles", href: "/articles" }, { t: "Submit" }]}>
      <h1>Submissions are closed</h1>
      <p className="doc-lede">
        Ledge Desk no longer takes articles through this form. If you sent one, the decision is below.
      </p>

      {!user ? (
        <section className="doc-sec">
          <h2>Sign in to see yours</h2>
          <SignIn next="/articles/submit" />
        </section>
      ) : (
        <>
          {editor && (
            <p className="doc-p"><Link href="/articles/review">Go to the review queue</Link></p>
          )}
          {editor && (
            <section className="doc-sec">
              <h2>Your article</h2>
              <SubmitForm defaultName={name} />
            </section>
          )}

          <section className="doc-sec">
            <h2>Your submissions</h2>
            {mine.length === 0 ? (
              <p className="doc-empty">Nothing sent yet.</p>
            ) : (
              <ul className="doc-list doc-arts">
                {mine.map((a) => (
                  <li key={a.id}>
                    {a.status === "published" && a.slug
                      ? <Link href={`/articles/${a.slug}`}>{a.title}</Link>
                      : <strong>{a.title}</strong>}
                    <span className={`doc-status ${a.status}`}>{STATUS_LABEL[a.status]} · sent {longDate(a.created_at)}</span>
                    {a.review_note && <span className="doc-note">Editor&apos;s note: {a.review_note}</span>}
                    {a.status === "pending" && <span><WithdrawButton id={a.id} /></span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </DocShell>
  );
}
