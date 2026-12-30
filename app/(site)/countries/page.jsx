import { Top, Foot } from "@/components/SiteFrame";
import CountryFind from "@/components/CountryFind";
import { countryList } from "@/lib/sovdata.mjs";
import { slugOf, plainName } from "@/lib/country-pages.mjs";

export const revalidate = 3600;
export const metadata = { title: "Who owes who | Ledge Desk", description: "What each country owes the rest of the world, who lent it, and how much of its export earnings go on repayments.", alternates: { canonical: "/countries" } };

export default async function Countries() {
  const list = (await countryList().catch(() => [])).map((c) => ({ name: plainName(c), slug: slugOf(c.name) })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <main>
        <section style={{ background: "#ffe05c" }}><Top sky="#ffe05c" /><div className="band"><div className="in">
          <h1>Who owes who</h1>
          <p style={{ marginTop: 14, fontSize: 19 }}>What each country owes the rest of the world, and who lent it. The World Bank collects these figures for low and middle income countries, so richer ones aren&apos;t here.</p>
        </div></div></section>
        <section className="band"><div className="in">{list.length ? <CountryFind list={list} /> : <p>The World Bank&apos;s figures aren&apos;t loading right now. Try again in a few minutes.</p>}</div></section>
      </main>
      <Foot count="CTRY" />
    </>
  );
}
