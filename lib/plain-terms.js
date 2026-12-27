/**
 * Extra terms for Plain English on screens that carry news rather than lessons (27 Dec). The glossary in
 * lib/content.js is mostly futures vocabulary; headlines and AI notes use these more. Hand-written,
 * one or two plain sentences each, no figures that go stale. Shown only by components/PlainEnglish.jsx.
 */
export const EXTRA_TERMS = [
  ["Inflation", "Prices in general rising over time, so the same money buys less. Usually measured as the yearly change in a basket of everyday prices."],
  ["CPI", "Consumer Price Index: the government's measure of what a typical basket of household goods and services costs. Its yearly change is the headline inflation rate."],
  ["Interest rate", "The price of borrowing money, given as a percentage a year. Higher rates make loans dearer and savings pay more."],
  ["Interest rates", "The price of borrowing money, given as a percentage a year. Higher rates make loans dearer and savings pay more."],
  ["Central bank", "The public institution that sets a country's main interest rate and issues its money, such as the Fed in the US or the Bank of England."],
  ["Rate cut", "A central bank lowering its main interest rate, usually to make borrowing cheaper and support a slowing economy."],
  ["Rate hike", "A central bank raising its main interest rate, usually to cool spending and bring inflation down."],
  ["Basis points", "Hundredths of a percentage point. 25 basis points is 0.25%, so a rate going from 4.00% to 4.25% rose 25 basis points."],
  ["Recession", "A period when an economy shrinks rather than grows, usually with job losses. A common rule of thumb is two quarters in a row of falling output."],
  ["GDP", "Gross domestic product: the total value of everything an economy produces in a period. Its growth rate is the main measure of how an economy is doing."],
  ["Bond", "A loan you make to a government or company in return for regular interest and your money back on a set date."],
  ["Bonds", "Loans made to governments or companies in return for regular interest and the money back on a set date."],
  ["Treasuries", "Bonds issued by the US government. They are treated as the safest dollar investment, so their yields anchor borrowing costs worldwide."],
  ["Gilts", "Bonds issued by the UK government."],
  ["Equities", "Another word for shares: part-ownership of companies."],
  ["Index", "A single number that tracks a group of shares or prices, such as the S&P 500 for 500 large US companies."],
  ["ETF", "Exchange-traded fund: a fund you can buy and sell like a share, usually holding a whole index or basket at once."],
  ["Dividend", "A slice of a company's profit paid out to its shareholders, usually in cash."],
  ["Earnings", "A company's profit over a period. 'Earnings season' is when most listed companies report their latest quarter."],
  ["Market cap", "What a company's shares are worth in total: the share price times the number of shares."],
  ["Bear market", "A long fall in prices, often defined as 20% or more from the last high."],
  ["Bull market", "A long rise in prices, the opposite of a bear market."],
  ["Sell-off", "A short spell of heavy selling that pushes prices down quickly."],
  ["Rally", "A spell of rising prices, often after a fall."],
  ["Tariff", "A tax a country charges on goods coming in from abroad."],
  ["Tariffs", "Taxes a country charges on goods coming in from abroad."],
  ["Sanctions", "Penalties one country puts on another, such as bans on trade, payments or travel, to pressure its government."],
  ["Default", "Failing to make a payment on a debt when it is due."],
  ["Sovereign debt", "Money owed by a national government."],
  ["Credit rating", "A grade from an agency such as S&P or Moody's on how likely a borrower is to repay its debts."],
  ["Liquidity", "How easily something can be bought or sold quickly without moving its price much."],
  ["Bailout", "Rescue money given to a failing company, bank or country, usually by a government or the IMF."],
  ["IMF", "International Monetary Fund: lends to countries in financial trouble, usually with conditions attached."],
  ["Fed", "The Federal Reserve, the US central bank. It sets the main US interest rate."],
  ["ECB", "European Central Bank: sets interest rates for the countries that use the euro."],
  ["OPEC", "A group of oil-producing countries that coordinate how much oil they pump, which moves oil prices."],
  ["Hedge fund", "A lightly regulated investment fund for wealthy clients and institutions, free to bet on prices falling as well as rising."],
  ["Private equity", "Firms that buy whole companies, usually with borrowed money, aiming to sell them later at a profit."],
  ["IPO", "Initial public offering: when a company first sells shares to the public on a stock exchange."],
  ["Stimulus", "Government spending or central-bank action meant to boost a weak economy."]
];

/** Everyday words in the futures glossary that would light up ordinary news; left to the lessons. */
export const AMBIGUOUS = new Set(["long", "short", "contract", "premium", "spread", "roll", "tick", "basis", "carry", "option", "hedge", "margin", "underlying", "fundamentals", "expiry", "liquidation", "yield", "crush", "carryout"]);
