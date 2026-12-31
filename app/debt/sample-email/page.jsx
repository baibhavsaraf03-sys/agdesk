import { countryDetail } from "@/lib/sovdata.mjs";
import { describe, bn, lenderName } from "@/lib/debt-pages.mjs";
export const dynamic = "force-dynamic";
/** Mock-up of the first issue. News facts checked 31 Dec 2026 against the sources named under each item. */
export default async function Sample() {
  const d = await countryDetail("ZMB"), z = describe(d, "Zambia");
  return (
    <div className="ml">
      <header><b>Who Owes Whom</b><span>Sample issue, 31 December 2026</span></header>
      <h1>Ethiopia settles. Senegal is next.</h1>
      <section>
        <h2>Ethiopia is out of its bond default</h2>
        <p>Three years after it missed a payment, Ethiopia has swapped its $1 billion bond. For every $1,000 they held, investors received $880 in new notes paying 6.15% until 2029, plus cash and a warrant tied to a future bond. Holders of 98.46% agreed. It settled on 18 December.</p>
        <p className="s">Sources: Ethiopia Ministry of Finance; Capital Ethiopia, 23 December</p>
      </section>
      <section>
        <h2>Senegal gets its IMF money, and a warning</h2>
        <p>On 21 December the IMF approved about $2 billion over three years. A week later, a committee holding about $3.2 billion of Senegal's bonds said the talks could drag on unless every group of lenders negotiates at the same time.</p>
        <p className="s">Sources: IMF Country Report 26/331; Reuters, 30 December</p>
      </section>
      <section className="n"><p className="big">$9.4 trillion</p><p>What developing countries owed abroad at the end of 2025, the most on record.</p><p className="s">Source: World Bank, International Debt Report 2026</p></section>
      <section>
        <h2>One country: Zambia</h2>
        <p>{z.lede} {z.trend}</p>
        <ol>{d.lenders.slice(0, 4).map((l) => <li key={l.id}><span>{lenderName(l.name)}</span><em>{bn(l.value)}</em></li>)}</ol>
        <p><a href="/debt/zambia">See everyone Zambia owes</a></p>
        <p className="s">Source: World Bank, International Debt Statistics, end of {z.last.year}</p>
      </section>
      <section className="ad"><p>One sponsor's line would go here, marked as an advert.</p></section>
      <footer>Written by Baibhav for Ledge Desk. For learning, not investment advice. Unsubscribe</footer>
    </div>
  );
}
