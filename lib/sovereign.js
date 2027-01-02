/**
 * Sovereign debt restructuring (SOV screen): the institutions, the process,
 * the cases and the law. Written by hand and checked against sources on
 * 2 Jan 2027, chiefly the Global Sovereign Debt Roundtable's 7th co-chairs'
 * progress report (14 Oct 2026). Case statuses go stale: re-check them against
 * the next GSDR report (April and October each year) and the debtors' own
 * finance ministry statements, and update `CHECKED`.
 *
 * Reference text, not market commentary: the hourly reads never rewrite it.
 */

export const CHECKED = "2 Jan 2027";

const GSDR7 = { t: "Global Sovereign Debt Roundtable, 14 Oct 2026", u: "https://documents1.worldbank.org/curated/en/099536310132623002/pdf/IDU-ad4e2e67-3b51-40f7-82b6-b0673b71218f.pdf" };
const PLAYBOOK = { t: "GSDR, Sovereign Debt Restructuring: A Playbook for Country Authorities (April 2026)", u: "https://www.imf.org/-/media/files/about/faq/gsdr/041526-gsdr-restructuring-playbook.pdf" };
const PARIS_CF = { t: "Paris Club: the Common Framework", u: "https://clubdeparis.org/en/sites/clubdeparis/accueil/dettes-traitements/traitements/reechelonnement-et-annulations/cadre-commun-et-lecons-tirees.html" };

/** Every source is dated in its name. */
const S = {
  gsdr: GSDR7,
  zmbEcf: { t: "IMF press release via Les Afriques, 14 Dec 2026", u: "https://lesafriques.com/en/2026/12/zambia-imf-approves-1-43-billion-credit-facility/" },
  zmbEnd: { t: "IMF, 27 Jan 2026", u: "https://www.imf.org/en/news/articles/2026/01/27/pr-26024-zambia-imf-executive-board-completes-sixth-review-under-the-extended-credit-facility" },
  ghaImf: { t: "IMF, Jul 2026", u: "https://www.elibrary.imf.org/view/journals/002/2026/212/article-A001-en.xml" },
  ghaWeb: { t: "GhanaWeb, Dec 2026", u: "https://www.ghanaweb.com/GhanaHomePage/business/Ghana-to-seal-four-more-debt-deals-by-year-end-2066303" },
  ethDone: { t: "Capital Ethiopia, 23 Dec 2026", u: "https://capitalethiopia.com/2026/12/23/ethiopia-finalizes-1b-eurobond-exchange-agreement/" },
  ethSixth: { t: "Capital Ethiopia, 21 Dec 2026", u: "https://capitalethiopia.com/2026/12/21/ethiopia-eyes-late-january-board-vote-on-combined-804m-imf-financing-package/" },
  ethFifth: { t: "IMF, 1 Jul 2026", u: "https://www.imf.org/en/news/articles/2026/07/01/pr26235-ethiopia-imf-completes-5th-review-under-ecf-arrangement" },
  ethCot: { t: "Ethiopia's finance ministry, 20 Aug 2026", u: "https://www.mofed.gov.et/blog/ethiopia-announces-favourable-comparability-of-treatment-assessment-of-official-creditor-committee-regarding-agreed-terms-of-eurobond-restructuring/" },
  ethNo: { t: "29 Jan 2026", u: "https://www.mofed.gov.et/blog/ethiopia-announces-assessment-of-official-creditor-committee-that-published-terms-of-eurobond-restructuring-are-noncompliant-with-the-comparability-of-treatment-principle/" },
  ethMay: { t: "27 May 2026", u: "https://www.mofed.gov.et/blog/update-on-the-restructuring-of-ethiopias-6625-notes-due-2024/" },
  ethAip: { t: "29 Jun 2026", u: "https://www.mofed.gov.et/blog/ethiopia-reaches-agreement-in-principle-with-ad-hoc-committee-of-bondholders-on-principal-financial-terms-of-restructuring-of-2024-notes/" },
  lkaSeventh: { t: "The Morning, 4 Dec 2026", u: "https://www.themorning.lk/articles/Qec104QIwRZitSNhNadX" },
  lkaSixth: { t: "IMF, 27 May 2026", u: "https://www.imf.org/en/news/articles/2026/05/27/pr26172-sri-lanka-imf-completes-combined-5th-and-6th-reviews-under-eff" },
  lkaCourt: { t: "Hamilton Reserve Bank v Sri Lanka, S.D.N.Y., 15 Dec 2026", u: "https://app.midpage.ai/document/hamilton-reserve-bank-ltd-v--baba402e-b236-40d7-9ec6-733bbc1e93b5" },
  ukrImf: { t: "Reuters, 22 Dec 2026", u: "https://www.thestar.com.my/news/world/2026/12/23/imf-warns-on-ukraine-debt-despite-16-billion-funding-as-war-drags-on" },
  ukrCnbc: { t: "CNBC, 23 Dec 2026", u: "https://www.cnbc.com/2026/12/23/imf-ukraine-debt-ceasfire-russia.html" },
  ukrGcu: { t: "Group of Creditors of Ukraine, 16 Apr 2026", u: "https://www.mof.go.jp/policy/international_policy/economic_assistance/others/20260416.pdf" },
  ukrStaff: { t: "IMF Country Report 26/188, Jul 2026", u: "https://www.imf.org/-/media/files/publications/cr/2026/english/1ukrea2026002.pdf" },
  ukrGdp: { t: "Interfax, 25 Dec 2025", u: "https://interfax.com/newsroom/top-stories/115448/" },
  senImf: { t: "IMF press release, 21 Dec 2026", u: "https://www.miragenews.com/imf-approves-2-billion-credit-facility-for-1799027/" },
  senOcc: { t: "Financial Afrik, 22 Dec 2026", u: "https://www.financialafrik.com/en/2026/12/22/breaking-news-senegal-imf-approves-2-1-billion-three-year-program/" },
  senForm: { t: "Reuters, Nov 2026", u: "https://www.cnbcafrica.com/2026/senegals-bilateral-lenders-form-official-creditor-committee-sources-say" },
  senAsk: { t: "Reuters, 2 Sep 2026", u: "https://polity.org.za/article/senegal-agrees-to-restore-debt-sustainability-in-return-for-imf-programme-2026-09-02" },
  senCfa: { t: "Capmad, 23 Dec 2026", u: "https://www.capmad.com/post/senegalimf-board-green-light-granted-but-trust-hinges-on-hidden-debt-clean-up" },
  senBonds: { t: "Bondholders' statement, Dec 2026", u: "https://www.prnewswire.com/news-releases/statement-of-senegals-steering-committee-of-bondholders-302976078.html" },
  venTotal: { t: "Reuters, 24 Nov 2026", u: "https://www.timeslive.co.za/news/world/2026-11-24-venezuela-unveils-economic-plan-as-debt-restructuring-looms/" },
  venAsk: { t: "Rio Times, 29 Dec 2026", u: "https://www.riotimesonline.com/venezuela-bondholders-press-debt-talks-2026/" },
  venImf: { t: "IMF, 21 Apr 2026", u: "https://www.imf.org/en/countries/ven/faq-imf-reengagement-with-venezuela" },
  venPdip: { t: "#PublicDebtIsPublic, Georgetown Law, 15 May 2026", u: "https://publicdebtispublic.mdi.georgetown.edu/wp/resources/green-light-red-tape-barriers-to-venezuelas-debt-restructuring/" },
  lbnMtv: { t: "MTV Lebanon, 13 Nov 2026", u: "https://www.mtv.com.lb/en/news/1758069" },
  lbnImf: { t: "Middle East Online, 14 Nov 2026", u: "https://middle-east-online.com/en/imf-says-more-work-needed-restructuring-lebanon%E2%80%99s-banking-sector" },
  lbnBonds: { t: "Reuters, 11 Jan 2026", u: "https://theprint.in/world/imf-sees-some-progress-on-lebanon-reforms-says-external-support-needed/2648768" },
  ids: { t: "World Bank debt statistics, end of 2025", u: "https://www.worldbank.org/en/programs/debt-statistics/ids" },
  tcdSla: { t: "IMF statement, Dec 2026", u: "https://www.miragenews.com/imf-reaches-staff-level-deal-with-chad-on-1799183/" },
  tcdEcf: { t: "IMF, 25 Jul 2025", u: "https://www.imf.org/en/news/articles/2025/07/25/pr25269-chad-imf-executive-board-approves-a-new-48-month-ecf-arrangement" },
  tcdDeal: { t: "IMF, 13 Nov 2022", u: "https://www.imf.org/en/news/articles/2022/11/13/pr-22379-chad-imf-managing-director-welcomes-debt-treatment" },
  tcdGlen: { t: "Reuters, 13 Nov 2022", u: "https://investing.com/news/economy/imf-says-chad-debt-deal-cuts-risks-protects-against-lower-oil-prices-2942411" },
  surParis: { t: "Paris Club, 2026", u: "https://clubdeparis.org/en/clubdeparis/accueil/donnees-publications/actualites/le-club-de-paris-a-accepte-la-proposition-du-suriname-de-rembourser-par-anticipation.html" },
  surPfa: { t: "IMF Country Report 26/131, 2026", u: "https://www.elibrary.imf.org/view/journals/002/2026/131/article-A001-en.xml" }
};

/**
 * Stage, in the order a case moves through it. Used for the tracker's label.
 */
export const STAGES = {
  talks: "Before a deal",
  official: "Official deal, private pending",
  closing: "Residual creditors only",
  paused: "Bonds done, official claims suspended",
  done: "Complete"
};

/** What each label means, shown beside it wherever the labels are listed. */
export const STAGE_MEANS = {
  talks: "No group of lenders has agreed terms. The country may have stopped paying, or may still be paying and have asked for talks.",
  official: "Other governments have agreed terms. Bondholders and banks haven't.",
  closing: "The main deals are done: bondholders have swapped their bonds, and other governments have agreed terms as a group. What is left is signing with each government in turn, and settling with a few smaller lenders or holdouts.",
  paused: "Bondholders have swapped their bonds. Other governments have paused payments and will agree final terms later.",
  done: "Every group of lenders in the restructuring has settled. The country can still owe a great deal."
};

export const CASES = [
  {
    id: "zmb", iso: "ZMB", name: "Zambia", frame: "Common Framework", stage: "closing",
    default: "Nov 2020",
    imf: "Extended Credit Facility approved Aug 2022; completed Jan 2026; a new 36-month programme of about $1.43bn approved 14 Dec 2026",
    official: "Agreement in principle Jun 2023; 10 of 16 bilateral agreements signed by Oct 2026",
    private: "Eurobond exchange closed May 2024; a few non-bonded commercial lenders remain",
    now: "Over 94% of the debt inside the restructuring is settled. The first Common Framework case to default and among the slowest: three and a half years from default to the bond exchange.",
    ref: { stage: [S.gsdr], imf: [S.zmbEcf, S.zmbEnd], official: [S.gsdr], private: [S.gsdr] },
    src: [S.gsdr, S.zmbEcf, S.zmbEnd]
  },
  {
    id: "gha", iso: "GHA", name: "Ghana", frame: "Common Framework", stage: "closing",
    default: "Dec 2022",
    imf: "Extended Credit Facility approved May 2023; sixth and final review Jul 2026, followed by a non-financing Policy Coordination Instrument",
    official: "Agreement in principle Jan 2024; 16 of 25 bilateral agreements signed by Oct 2026; the Bank of Ghana, which counts 24, expected four more by the end of December",
    private: "Domestic debt exchanged first (2023); about $13bn of Eurobonds exchanged in 2024 with a face-value haircut",
    now: "Residual non-bonded commercial creditors are under 5% of the perimeter, and the IMF reports all debt indicators back under its low-income thresholds.",
    ref: { stage: [S.gsdr], imf: [S.ghaImf, S.gsdr], official: [S.gsdr, S.ghaWeb], private: [S.gsdr] },
    src: [S.gsdr, S.ghaImf, S.ghaWeb]
  },
  {
    id: "eth", iso: "ETH", name: "Ethiopia", frame: "Common Framework", stage: "closing",
    default: "Dec 2023",
    imf: "Extended Credit Facility approved Jul 2024; fifth review completed Jul 2026; staff agreed the sixth on 21 Dec 2026, with the Board expected in late January 2027",
    official: "Agreement in principle Mar 2025, memorandum Jul 2025; 11 of 14 bilateral agreements signed by Oct 2026",
    private: "January 2026 bond deal rejected by the official creditors as too generous; a revised offer was rejected by bondholders in May; a third deal (29 Jun 2026: new $880m bond, a 12% haircut) was cleared as comparable on 20 Aug. Holders of 98.46% accepted, and the exchange settled on 18 Dec 2026: $897.54m of new 6.15% notes due 2029, plus cash and warrants.",
    now: "The clearest live test of comparability of treatment: the official creditor committee, co-chaired by China and France, vetoed a private deal it judged to ask too little of bondholders. The bond default is now over, three years on.",
    ref: { stage: [S.ethDone, S.gsdr], imf: [S.ethSixth, S.ethFifth], official: [S.gsdr], private: [S.ethDone, S.ethCot, S.ethAip, S.ethMay, S.ethNo] },
    src: [S.ethDone, S.gsdr, S.ethSixth, S.ethFifth, S.ethCot, S.ethAip, S.ethMay, S.ethNo]
  },
  {
    id: "lka", iso: "LKA", name: "Sri Lanka", frame: "Outside the Common Framework (middle income)", stage: "closing",
    default: "Apr 2022",
    imf: "Extended Fund Facility approved Mar 2023; combined fifth and sixth reviews May 2026; seventh review completed 2 Dec 2026",
    official: "Agreement in principle Nov 2023 with a committee of 17 creditors (co-chaired by Japan, India and France) plus a separate deal with China Exim; 9 of 17 bilateral agreements signed by Oct 2026",
    private: "Bond exchange completed at the end of 2024; a holdout, Hamilton Reserve Bank, won summary judgment in New York on 15 Dec 2026 and says it is owed about $370m",
    now: "About 94% of the external debt in the perimeter is done, about 99% counting agreements in principle. Domestic debt was restructured before the external deal. The holdout that refused the exchange has now won in court, though the amount of the judgment was still to be fixed in January 2027.",
    ref: { stage: [S.gsdr, S.lkaCourt], imf: [S.lkaSeventh, S.lkaSixth], official: [S.gsdr], private: [S.lkaCourt, S.gsdr] },
    src: [S.gsdr, S.lkaCourt, S.lkaSeventh, S.lkaSixth]
  },
  {
    id: "ukr", iso: "UKR", name: "Ukraine", frame: "Wartime, outside any framework", stage: "paused",
    default: "2022 standstill",
    imf: "Four-year programme of $8.1bn; second and third reviews completed 22 Dec 2026, releasing about $1.6bn",
    official: "Payments suspended by the Group of Creditors of Ukraine, which signed a new standstill in Apr 2026 and has promised to restructure its claims before the programme ends",
    private: "About $20bn of Eurobonds restructured in 2024; the 2015 GDP warrants ($2.6bn) exchanged into new notes due 2032 in Dec 2025 with 99.06% support",
    now: "The GDP warrants, which could have cost $6bn to $20bn if growth recovered, are gone. The IMF said in December 2026 that the debt is still unsustainable without further restructuring, and projects it at 131.7% of GDP in 2028.",
    ref: { stage: [S.ukrGcu, S.ukrGdp, S.ukrCnbc], imf: [S.ukrImf], official: [S.ukrGcu, S.ukrStaff], private: [S.ukrGdp] },
    src: [S.ukrGcu, S.ukrGdp, S.ukrCnbc, S.ukrImf, S.ukrStaff]
  },
  {
    id: "sen", iso: "SEN", name: "Senegal", frame: "Common Framework (requested)", stage: "talks",
    default: "Not in default; still paying external debt",
    imf: "Earlier $1.8bn programme suspended over misreported debt; a 36-month Extended Credit Facility of about $2bn approved 21 Dec 2026, with $365.6m available at once",
    official: "Common Framework treatment requested Sep 2026; an official creditor committee formed in late November, co-chaired by China and France, and committed on 18 Dec to negotiate",
    private: "CFA franc domestic debt kept outside the perimeter; the government calls it a reprofiling, not a restructuring. Bondholders asked in late December for talks to start without delay",
    now: "The next Common Framework case and the test of whether the process can run faster than it did for Zambia and Ethiopia.",
    ref: { stage: [S.senOcc, S.senAsk], imf: [S.senImf], official: [S.senOcc, S.senForm], private: [S.senBonds, S.senCfa] },
    src: [S.senOcc, S.senAsk, S.senImf, S.senForm, S.senBonds, S.senCfa]
  },
  {
    id: "ven", iso: "VEN", name: "Venezuela", frame: "Outside any framework", stage: "talks",
    default: "2017",
    imf: "No programme; engagement with the IMF and World Bank resumed in 2026",
    official: "China and Russia are thought to hold large claims on opaque terms",
    private: "Intent to restructure sovereign and PDVSA debt announced 13 May 2026; the government put the total at $237.5bn in Nov 2026, including $110.1bn of bonds with unpaid interest; Centerview Partners advises it. Bondholders asked for talks on 16 Dec; creditors' claims collide over CITGO in US courts",
    now: "Likely the largest and most legally tangled restructuring since Argentina. No terms yet, and US sanctions still limit what can be negotiated.",
    ref: { stage: [S.venTotal, S.venAsk], imf: [S.venImf], official: [S.venPdip], private: [S.venTotal, S.venAsk] },
    src: [S.venTotal, S.venAsk, S.venImf, S.venPdip]
  },
  {
    id: "lbn", iso: "LBN", name: "Lebanon", frame: "Outside any framework", stage: "talks",
    default: "Mar 2020",
    imf: "No programme; an IMF deal depends on a financial gap law still stuck in parliament and on changes to the 2025 bank resolution law. The finance minister hopes for agreement in early 2027",
    official: "Little owed to other governments, about $351m at the end of 2025; the problem is private and domestic",
    private: "About $31bn of Eurobonds in default for over six years",
    now: "No restructuring can start until an IMF programme exists, and that waits on Lebanon's own banking laws.",
    ref: { stage: [S.lbnMtv, S.lbnImf], imf: [S.lbnMtv, S.lbnImf], official: [S.ids], private: [S.lbnBonds] },
    src: [S.lbnMtv, S.lbnImf, S.ids, S.lbnBonds]
  },
  {
    id: "tcd", iso: "TCD", name: "Chad", frame: "Common Framework", stage: "done",
    default: "None on bonds; debt to Glencore restructured",
    imf: "Extended Credit Facility approved Dec 2021; a new four-year programme of about $625m approved 25 Jul 2025, with staff agreement on its first two reviews in Dec 2026",
    official: "Agreement Nov 2022: no nominal relief, since higher oil prices restored sustainability",
    private: "Glencore-led commercial loans reprofiled",
    now: "The first Common Framework case, closed in under two years but with almost no debt reduction.",
    ref: { stage: [S.gsdr, S.tcdDeal], imf: [S.tcdSla, S.tcdEcf], official: [S.tcdDeal, S.tcdGlen], private: [S.tcdGlen] },
    src: [S.gsdr, S.tcdDeal, S.tcdSla, S.tcdEcf, S.tcdGlen]
  },
  {
    id: "sur", iso: "SUR", name: "Suriname", frame: "Outside the Common Framework", stage: "done",
    default: "2020",
    imf: "Extended Fund Facility, final review Apr 2025",
    official: "Paris Club and other official creditors agreed; the Paris Club agreed on 20 Apr 2026 to early repayment of the rescheduled debt, since completed",
    private: "Bond exchange closed Nov 2023, with an oil-linked value recovery instrument, which was bought back in Jan 2026",
    now: "Finished: the IMF's 2026 assessment says the programme restored fiscal and debt sustainability.",
    ref: { stage: [S.gsdr, S.surPfa], imf: [S.gsdr], official: [S.surParis, S.gsdr], private: [S.gsdr, S.surPfa] },
    src: [S.gsdr, S.surPfa, S.surParis]
  }
];

/** Who sits at the table, in the order they usually act. */
export const PLAYERS = [
  {
    name: "International Monetary Fund",
    short: "IMF",
    role: "Decides how much relief is needed and lends while it happens.",
    body: [
      "With the World Bank, the IMF writes the debt sustainability analysis that sets the size of the hole: how much debt service must be cut, over what years, for the country to recover. That figure, the restructuring envelope, is what every creditor then negotiates over.",
      "It will not approve a programme for a country whose debt is unsustainable unless creditors give credible assurances that they will restructure. Since 2023 those financing assurances can come before a final deal, which lets IMF money flow earlier.",
      "IMF loans themselves are never restructured: the Fund is treated as a preferred creditor and is paid first."
    ],
    src: [PLAYBOOK]
  },
  {
    name: "World Bank",
    short: "IDA / IBRD",
    role: "Co-writes the analysis, keeps lending, publishes the data.",
    body: [
      "The Bank's IDA arm gives grants and very cheap loans to the poorest countries, and it keeps lending through a restructuring. Like the IMF, it does not take haircuts on its own loans.",
      "Its International Debt Statistics are the standard public source for who a country owes. In September 2026 the two institutions approved a new low-income debt sustainability framework, which applies to analyses after their boards' 2027 summer recess."
    ],
    src: [GSDR7]
  },
  {
    name: "Paris Club",
    short: "Since 1956",
    role: "The traditional club of government lenders.",
    body: [
      "An informal group of mostly Western creditor governments, run from the French Treasury, that began when Argentina met its public creditors in Paris in 1956. It works by consensus and treats debtors case by case, and only once an IMF programme is in place.",
      "Its key rule is comparability of treatment: a country that gets relief from the Club must not then give better terms to any other creditor. Its standard terms (Classic, Houston, Naples, Cologne) and the 2003 Evian approach set how generous a deal can be."
    ],
    src: [{ t: "Paris Club", u: "https://clubdeparis.org/en/sites/clubdeparis/accueil.html" }]
  },
  {
    name: "G20 Common Framework",
    short: "Since Nov 2020",
    role: "Brings China and other new lenders to the same table.",
    body: [
      "For low-income countries, the Paris Club now sits in one official creditor committee with China, India, Saudi Arabia and others. The committee agrees terms with the debtor, then each creditor signs its own bilateral agreement, which can take a year or more.",
      "Four countries have used it: Chad, Zambia, Ghana and Ethiopia. Senegal asked to be the fifth in September 2026. Its weak points are speed and disputes between creditors over what counts as comparable."
    ],
    src: [PARIS_CF, GSDR7]
  },
  {
    name: "Global Sovereign Debt Roundtable",
    short: "Since 2023",
    role: "Where everyone agrees the rules of thumb.",
    body: [
      "Co-chaired by the IMF, the World Bank and the G20 presidency, with debtors, official lenders and private creditors in the room. It reports progress each April and October and publishes a playbook for governments facing restructuring.",
      "Its recent agreements: bilateral deals should normally be signed within 12 months of the committee's memorandum, a template memorandum now exists, and there is no presumption either way about including domestic debt."
    ],
    src: [GSDR7, PLAYBOOK]
  },
  {
    name: "Private creditors",
    short: "Bondholders and banks",
    role: "Negotiate last, and bind each other by vote.",
    body: [
      "Bondholders organise into ad hoc committees with financial and legal advisers; commercial banks and commodity traders negotiate separately. They usually settle after the official creditors, and the official committee then checks whether the deal is comparable.",
      "Modern bonds carry collective action clauses: if a large enough majority agrees, the new terms bind everyone, which limits holdouts. Recent deals often add value recovery instruments that pay more if the economy or a commodity does better than the IMF forecast."
    ],
    src: [PLAYBOOK]
  },
  {
    name: "China",
    short: "Largest bilateral lender to many poor countries",
    role: "A creditor the old system was not built for.",
    body: [
      "Chinese state lenders are the biggest official creditor for many low-income countries but are not Paris Club members. China co-chairs committees under the Common Framework (Zambia, Ethiopia) and has pressed hard for strict comparability, arguing that private and multilateral lenders should share losses too.",
      "Arguments over which Chinese lenders count as official, and whether the World Bank and IMF should take losses, slowed Zambia's case in particular."
    ],
    src: [{ t: "CNBC Africa, Paris Club says Common Framework needs fixing", u: "https://www.cnbcafrica.com/2026/debt-restructuring-framework-for-poorer-nations-needs-fixing-paris-club-says" }]
  }
];

/** How a restructuring runs, condensed from the GSDR playbook. */
export const STEPS = [
  { t: "Stop and prepare", d: "The government decides its debt cannot be paid, often suspends payments, and hires financial and legal advisers. It talks to IMF and World Bank staff early." },
  { t: "Size the hole", d: "IMF and World Bank staff write the debt sustainability analysis and the programme's numbers. These fix the restructuring envelope: how much relief creditors must give in total." },
  { t: "Staff-level agreement", d: "The IMF and the government agree a programme of reforms and loans, still subject to the IMF Board." },
  { t: "Financing assurances", d: "Official creditors form a committee and promise to restructure in line with the envelope. With those assurances the IMF Board approves the programme and money starts to flow." },
  { t: "Official deal", d: "The committee agrees terms in principle, then a memorandum, then each government signs a bilateral agreement. The playbook now expects that within 12 months of the memorandum." },
  { t: "Private deal", d: "Bondholders and commercial lenders negotiate. The official committee checks that their deal is comparable before it goes ahead." },
  { t: "Exchange", d: "Old bonds are swapped for new ones. Collective action clauses bind the minority who vote no; any who still refuse may sue." },
  { t: "Back to normal", d: "The IMF programme runs its reviews, and the country tries to return to markets. Holdout litigation can go on for years." }
];

/** Concepts a reader needs to follow the cases. */
export const TERMS = [
  { t: "Comparability of treatment", d: "No creditor should get a better deal than the official creditors gave. Measured mainly by the cut in net present value and by debt service relief during the IMF programme, not only by the face-value haircut." },
  { t: "Restructuring perimeter", d: "Which debts are inside the deal. IMF and World Bank loans and, usually, short-term trade finance are outside; domestic debt may or may not be." },
  { t: "Haircut", d: "The loss to creditors. A face-value haircut cuts the amount owed; a net present value haircut also counts lower interest and longer maturities, and is usually larger." },
  { t: "Preferred creditor treatment", d: "The custom that the IMF and the multilateral banks are repaid in full and take no losses. China and others have challenged it for the development banks." },
  { t: "Lending into arrears", d: "The IMF policy that lets it lend to a country that is behind on payments to private creditors if the country is negotiating in good faith, and to official creditors only under stricter conditions." },
  { t: "Value recovery instrument", d: "An extra payment that kicks in if growth, exports or a commodity price beats the IMF forecast. Used in Ghana, Zambia, Sri Lanka and Suriname to bridge disagreements about the future." },
  { t: "Holdout", d: "A creditor who refuses the exchange and sues for full payment, often having bought the debt cheaply on the secondary market. Critics call them vulture funds." }
];

/** The law and the courts. */
export const LAW = [
  {
    t: "NML Capital v Argentina (New York, 2012–2016)",
    d: "Holdouts from Argentina's 2001 default persuaded Judge Griesa that the bonds' pari passu (equal treatment) clause barred Argentina from paying the 93% who had exchanged unless it also paid the holdouts in full. The Second Circuit upheld the injunction and the US Supreme Court declined to hear the case in 2014, blocking Argentina's payments. Argentina settled in 2016, paying the largest holdouts about 75% of their judgments, roughly $4.65bn to NML and the funds alongside it.",
    src: [{ t: "Jones Day, Sovereign Debt Update (2016)", u: "https://jonesday.com/Sovereign-Debt-Update-06-01-2016" }, { t: "VOA (Reuters): Argentina settles with holdouts", u: "https://voanews.com/a/argentina-creditors-settle-fourteen-years-default-billions/3213996.html" }]
  },
  {
    t: "Donegal International v Zambia [2007] EWHC 197 (Comm)",
    d: "A fund bought a Zambian debt (from 1979 loans for Romanian tractors) for about $3.3m in 1999 and sued in London for over $55m. The court held Zambia bound by its 1999 settlement but cut the sum sharply, rejecting much of the interest and costs. The case became the leading argument for the UK's 2010 law.",
    src: [{ t: "Judgment, [2007] EWHC 197 (Comm)", u: "https://www.felixsalmon.com/donegal_zambia.pdf" }, { t: "Elusive certainty: implications of Donegal v Zambia (IFLR)", u: "https://core.ac.uk/download/42338017.pdf" }]
  },
  {
    t: "Debt Relief (Developing Countries) Act 2010 (UK)",
    d: "Limits what a creditor can recover in UK courts on the debt of a heavily indebted poor country to what it would have received under the HIPC initiative's terms. Made permanent in 2011.",
    src: []
  },
  {
    t: "Belgium's law of 12 July 2015",
    d: "Lets Belgian courts limit a creditor to the price it paid for sovereign debt when it seeks an illegitimate advantage, for example by buying at a deep discount and suing a country in crisis.",
    src: []
  },
  {
    t: "Collective action clauses",
    d: "Clauses that let a supermajority of bondholders change payment terms for all. Since the 2014 model clauses, a single vote across all bond series (aggregation) stops holdouts from buying a blocking stake in one series. Greece in 2012 wrote such a clause into its own law retroactively for local-law bonds.",
    src: []
  },
  {
    t: "Hamilton Reserve Bank v Sri Lanka (New York, 15 December 2026)",
    d: "A holder of Sri Lanka's 2022 bond refused the exchange and sued for full payment. Judge Denise Cote granted it summary judgment: the missed payment was not disputed, and she rejected Sri Lanka's argument that the bank held the bonds for someone else. Hamilton bought about $114m face value for over $90m in 2021 and now holds over $250m. It says it is owed about $370m; submissions on the amount were due by 11 January 2027.",
    src: [{ t: "Opinion, 1:22-cv-05199 (S.D.N.Y.)", u: "https://app.midpage.ai/document/hamilton-reserve-bank-ltd-v--baba402e-b236-40d7-9ec6-733bbc1e93b5" }, { t: "Business Wire, 15 Dec 2026", u: "https://www.businesswire.com/news/home/20261215114599/en/Hamilton-Reserve-Bank-Wins-US$370-Million-New-York-Court-Summary-Judgment-Against-Sri-Lanka" }]
  },
  {
    t: "New York bills (proposed, not law)",
    d: "New York law governs about half of sovereign bonds. The Sovereign Debt Stability Act would create a restructuring process with caps on holdout recoveries; a narrower champerty bill would let courts dismiss claims on debt bought mainly to sue. Neither has passed both houses as of November 2026.",
    src: [{ t: "NY Senate, S2333 Sovereign Debt Stability Act", u: "https://www.nysenate.gov/legislation/bills/2025/S2333" }, { t: "Insurance Journal, 4 Jun 2026", u: "https://amp.insurancejournal.com/news/east/2026/06/04/872397.htm" }]
  }
];

/** Headlines about sovereign debt, for the live list on the screen. */
export const SOV_RE = /\b(IMF|International Monetary Fund|World Bank|Paris Club|Common Framework|bondholders?|Eurobonds?|haircut|debt (relief|restructuring|treatment|swap|default)|sovereign (debt|default|bonds?)|defaults? on|creditors?)\b/i;

/** Ready questions for the analyst. */
export const SOV_QUESTIONS = [
  ["Comparability of treatment", "Explain comparability of treatment in sovereign debt restructuring, using Ethiopia's 2026 bond deal as the example: why the January deal was rejected and what changed by June."],
  ["Why the IMF goes first", "Why does the IMF's debt sustainability analysis come before any creditor negotiation, and what are financing assurances?"],
  ["How CACs stop holdouts", "How do aggregated collective action clauses work, and why did Argentina's older bonds let holdouts win the pari passu case?"],
  ["Is the Common Framework working?", "Is the G20 Common Framework working? Compare Chad, Zambia, Ghana and Ethiopia on speed and debt relief, and say what Senegal's case will test."]
];
