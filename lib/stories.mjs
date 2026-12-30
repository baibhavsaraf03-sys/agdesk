/**
 * The weekly true stories (30 Dec, owner: "do both and make sure I don't have to do any work for it").
 * Researched and written by Claude from the sources listed under each one; never rewritten by the free
 * writers, because they name real people and firms. Each story appears by itself on its `out` date
 * (London time), and scripts/reels/post.mjs --series=story films it that evening.
 * Rules for a new one: closed cases or dated facts, every figure in a listed source, the other side's
 * case stated fairly, no names of living private people unless a court or a major paper did it first.
 * `s` is the drawing for lib/story-scenes.mjs. Nothing here is the owner's own writing: do not credit him.
 */
export const STORIES = [
  {
    n: 1, slug: "the-ship", out: "2026-12-30", title: "The day a hedge fund took a navy ship", short: "The ship",
    tease: "Argentina owed money. So a fund in New York went after one of its ships, in Ghana.",
    sky: "#ff6b4a", cover: { sky: ["#ff6b4a", "#ffb27a"], sea: "#0a5a69", p: ["sun", "crane", "ship", "dock", "chain", "theo"] },
    beats: [
      { w: "October 2012", h: "The ship pulls in", p: "A tall white ship sails into Tema, in Ghana. It belongs to the Argentine navy. About 300 sailors and cadets are on board, on a training voyage. It is a friendly visit.", s: { sky: ["#ffb648", "#ffe3a0"], sea: "#0e6f7d", p: ["sun", "crane", "shipfull", "dock", "theo"] } },
      { w: "2 October 2012", h: "Then a court says it can't leave", p: "A judge in Ghana orders the ship held. Not for smuggling. Not for spying. For a debt. A fund called NML Capital says Argentina owes it 300 million dollars, and this ship is something of Argentina's that it can reach.", s: { sky: ["#ff6b4a", "#ffb27a"], sea: "#0a5a69", p: ["sun", "crane", "ship", "dock", "chain", "theo"] } },
      { w: "2001 to 2012", h: "Go back eleven years", p: "In 2001 Argentina stopped paying its bonds. Most lenders later took a deal and got back about 30 percent. A few refused. Some of those had bought the bonds cheaply, and wanted them paid in full.", s: { sky: ["#e9553b", "#f7a072"], ground: "#07404d", p: ["paper:BOND", "theo"] } },
      { w: "October to December 2012", h: "The crew goes home. The ship can't", p: "Most of the crew fly home that October. The captain and 44 others stay behind. In November the port comes to move the ship, and the sailors pull up the gangway and show their rifles. The port says it only wanted to talk. Nobody fires.", s: { sky: ["#1c2f5c", "#6b4c86"], sea: "#06303d", p: ["moon", "ship", "dock", "chain", "theo"] } },
      { w: "15 December 2012", h: "A court in Hamburg answers", p: "The United Nations tribunal for the law of the sea agrees, and it is unanimous. Ghana must let the ship go, with no conditions. A few days later, she sails.", s: { sky: ["#35a7c4", "#c9eef0"], sea: "#0a5a69", p: ["sun", "shipfull"] } },
      { w: "2016", h: "The fund lost the ship. It won the money", p: "In 2016 Argentina settled. By one critical estimate, NML collected 2.28 billion dollars on bonds that had cost it about 177 million. The fund's side is just as simple. A contract is a contract, and the courts agreed.", s: { sky: ["#ffb648", "#ffe3a0"], ground: "#07404d", p: ["stacks:177:2280:$177m paid:$2.28bn received", "theo"] } }
    ],
    ask: "Was the fund right to chase the ship?", iso: "ARG", country: "Argentina",
    src: [["Tribunal for the Law of the Sea, order of 15 December 2012", "https://www.itlos.org/fileadmin/itlos/documents/press_releases_english/PR_188_E.pdf"], ["UPI, 15 December 2012", "https://www.upi.com/Top_News/US/2012/12/15/UN-Ghana-must-free-Argentine-ship/53271355621183/"], ["AFP, 11 November 2012 (the rifles, and the port's account)", "https://www.emirates247.com/news/region/argentines-brandish-guns-over-ship-in-ghana-2012-11-11-1.482649"], ["Tribunal press release, 14 November 2012 (the crew who stayed)", "https://www.itlos.org/fileadmin/itlos/documents/press_releases_english/PR_182_E.pdf"], ["PBS, 20 December 2001 (the president's helicopter)", "https://www.pbs.org/newshour/economy/latin_america-july-dec01-argentina_12-20"], ["NPR, 10 January 2013 (the homecoming and the rented plane)", "https://www.npr.org/transcripts/169077531"], ["RNZ, 23 December 2012", "https://www.radionz.co.nz/news/world/124145/detained-ship-set-free"], ["Guzman and Stiglitz, 2016 (the estimate of the return)", "https://cgt.columbia.edu/news/stiglitz-hedge-funds-held-argentina-ransom"]]
  },
  {
    n: 2, slug: "the-country-that-wasnt-there", out: "2027-01-06", title: "He sold bonds for a country that wasn't there", short: "Poyais",
    tease: "In 1822 London lent £200,000 to a nation called Poyais. Then people moved there.",
    sky: "#19a08a", cover: { sky: ["#19a08a", "#ffd76a"], sea: "#0b5c63", p: ["sun", "jungle", "beach", "theo"] },
    beats: [
      { w: "1821", h: "A prince comes to London", p: "A Scottish soldier named Gregor MacGregor arrives with wonderful news. He says a king in Central America has made him prince of a country called Poyais. Rich soil, clean rivers, friendly people.", s: { sky: ["#ffb648", "#ffe3a0"], ground: "#6b2f4a", p: ["bank", "theo"] } },
      { w: "October 1822", h: "The city lends him £200,000", p: "New nations in Latin America are borrowing in London, and investors can't get enough. So Poyais borrows too. 200,000 pounds in bonds. There is a guidebook. There is even printed money.", s: { sky: ["#e9553b", "#f7a072"], ground: "#6b2f4a", p: ["paper:POYAIS", "theo"] } },
      { w: "September 1822 to January 1823", h: "Two ships set sail", p: "About 250 people set sail to live there. Doctors, a banker, whole families. Many swap their pounds for Poyais dollars before they board.", s: { sky: ["#35a7c4", "#c9eef0"], sea: "#0a5a69", p: ["sun", "shipfull"] } },
      { w: "March 1823", h: "There is nothing there", p: "No city. No harbour. No bank. Only forest, and the people from the first ship, already sick. More than half of the settlers died.", s: { sky: ["#0f6b62", "#c9b85a"], sea: "#0b4a50", p: ["jungle", "beach", "theo"] } },
      { w: "1823", h: "He does it again", p: "The survivors get home and tell the newspapers. MacGregor has already left for Paris, where he starts selling Poyais to the French.", s: { sky: ["#1c2f5c", "#6b4c86"], ground: "#2c1f3d", p: ["moon", "bank", "theo"] } },
      { w: "Today", h: "A lie, mostly", p: "So was it all a lie? Mostly, yes. But some historians see it as less simple. He did claim a real grant of land from a local king. And nobody in London had a rule for what counts as a country before you lend to one.", s: { sky: ["#19a08a", "#ffd76a"], ground: "#0b4a50", p: ["paper:POYAIS", "theo"] } }
    ],
    ask: "Whose job was it to check?", iso: "HND", country: "Honduras",
    src: [["Clavel, 'What's in a Fraud?', Enterprise and Society", "https://www.cambridge.org/core/journals/enterprise-and-society/article/abs/whats-in-a-fraud-the-many-worlds-of-gregor-macgregor-18171824/18C69E0C9D7E0878A96E17E2B0B9E12F"], ["History.com, The con man who invented his own country", "https://www.history.com/articles/the-con-man-who-invented-his-own-country"], ["Undiscovered Scotland, Gregor MacGregor", "https://undiscoveredscotland.co.uk/usbiography/mac/gregormacgregor.html"]]
  },
  {
    n: 3, slug: "the-tractors", out: "2027-01-13", title: "The $3 million debt that cost Zambia $15 million", short: "The tractors",
    tease: "Zambia was about to settle an old bill with Romania. Someone else bought the bill first.",
    sky: "#f2a62c", cover: { sky: ["#f2a62c", "#ffe3a0"], ground: "#a5522a", p: ["sun", "field", "tractor", "theo"] },
    beats: [
      { w: "April 1979", h: "Zambia buys farm machines", p: "Zambia needs tractors. Romania makes them, and lends Zambia about 15 million dollars to buy them. Then Zambia's economy struggles, and the payments fall behind.", s: { sky: ["#f2a62c", "#ffe3a0"], ground: "#a5522a", p: ["sun", "field", "tractor", "theo"] } },
      { w: "January 1999", h: "Someone else buys the bill", p: "Twenty years on, Zambia and Romania are talking about settling for around 3 million dollars. Before they finish, a company called Donegal International buys the debt from Romania, for about the same price.", s: { sky: ["#e9553b", "#f7a072"], ground: "#5b2a1c", p: ["paper:SOLD", "theo"] } },
      { w: "2003", h: "Zambia signs", p: "In 2003 Zambia agrees to pay the new owner about 15 million dollars. It pays some of that, then stops. Donegal goes to court in London and asks for 55 million.", s: { sky: ["#ffb648", "#ffe3a0"], ground: "#5b2a1c", p: ["stacks:3.2:55:$3.2m paid:$55m claimed", "theo"] } },
      { w: "15 February 2007", h: "The judge is not impressed. With anyone", p: "The judge says some of the fund's witnesses were less than candid. But Zambia signed, and a signature counts. What he won't allow is the extra interest, which he treats as a penalty.", s: { sky: ["#35a7c4", "#c9eef0"], ground: "#07404d", p: ["court", "theo"] } },
      { w: "April 2007", h: "About 15 million", p: "Zambia is ordered to pay roughly 15 and a half million dollars. Far less than the fund asked for. About five times what the fund had paid.", s: { sky: ["#f2a62c", "#ffe3a0"], ground: "#a5522a", p: ["stacks:3.2:15.5:$3.2m paid:$15.5m awarded", "theo"] } },
      { w: "2010", h: "Then the law changed", p: "Three years later Britain passed a law limiting what a creditor can collect in its courts from the world's poorest countries. The funds' answer is that someone has to buy old debts, or nobody will risk lending in the first place.", s: { sky: ["#ff6b4a", "#ffb27a"], ground: "#07404d", p: ["sun", "court", "theo"] } }
    ],
    ask: "Should old debts be for sale?", iso: "ZMB", country: "Zambia",
    src: [["Donegal International v Zambia [2007] EWHC 197 (Comm), the judgment", "https://www.felixsalmon.com/donegal_zambia.pdf"], ["Laryea, Donegal v Zambia and the Persistent Debt Problems of Low-Income Countries", "https://core.ac.uk/download/62553039.pdf"], ["D+C Development and Cooperation, on the April 2007 award", "https://www.dandc.eu/en/article/public-debt-relief-can-benefit-private-sector-creditors"], ["Debt Relief (Developing Countries) Act 2010", "https://www.legislation.gov.uk/ukpga/2010/22"]]
  },
  {
    n: 4, slug: "the-price-of-freedom", out: "2027-01-20", title: "The country that had to pay for its own freedom", short: "The price of freedom",
    tease: "Haiti won its independence. Twenty-one years later, warships arrived with a bill.",
    sky: "#c23a4b", cover: { sky: ["#c23a4b", "#f7a072"], sea: "#20314f", p: ["sun", "warships", "beach", "theo"] },
    beats: [
      { w: "1804", h: "Haiti is free", p: "In 1804, after a revolution led by people who had been enslaved, Haiti declares independence from France.", s: { sky: ["#ffb648", "#ffe3a0"], sea: "#0e6f7d", p: ["sun", "hills", "beach", "theo"] } },
      { w: "April 1825", h: "The warships come back", p: "Twenty-one years later, French warships appear with a demand. 150 million francs, to repay the former slave owners for what they had lost. Part of what they had lost was the people of Haiti.", s: { sky: ["#c23a4b", "#f7a072"], sea: "#20314f", p: ["warships", "beach", "theo"] } },
      { w: "1825", h: "Borrow from us to pay us", p: "Haiti can't find the first payment. So it borrows 30 million francs from bankers in France, to pay France. The bankers keep 6 million of it as their fee.", s: { sky: ["#e9553b", "#f7a072"], ground: "#20314f", p: ["stacks:6:24:6m kept by bankers:24m sent to France", "theo"] } },
      { w: "1838", h: "A smaller bill, a longer one", p: "In 1838, with warships sent again, the total is cut to 90 million francs. Haiti goes on paying for decades, and takes new loans to clear the old ones.", s: { sky: ["#1c2f5c", "#6b4c86"], sea: "#141f38", p: ["moon", "warships", "beach", "theo"] } },
      { w: "1947", h: "The last payment", p: "The loans that grew out of that bill weren't cleared until 1947. The New York Times estimates that Haiti paid about 112 million francs, or 560 million in today's dollars.", s: { sky: ["#35a7c4", "#c9eef0"], ground: "#20314f", p: ["paper:1825-1947", "theo"] } },
      { w: "April 2025", h: "Two hundred years later", p: "In 2025 France's president set up a commission of French and Haitian historians to study what the debt did. Haiti has asked for the money back. France has not agreed to pay it.", s: { sky: ["#c23a4b", "#f7a072"], sea: "#20314f", p: ["sun", "hills", "beach", "theo"] } }
    ],
    ask: "Should it be paid back?", iso: "HTI", country: "Haiti",
    src: [["UN News, April 2025", "https://news.un.org/en/story/2025/04/1162406"], ["The New York Times, data on Haiti's payments", "https://github.com/nytimes/haiti-debt"], ["Oosterlinck, Panizza, Weidemaier and Gulati, Boston University Law Review", "https://www.bu.edu/bulawreview/files/2022/05/OOSTERLINCK-PANIZZA-WEIDEMAIER-GULATI.pdf"], ["Wilson Center, on the total paid", "https://www.wilsoncenter.org/ru/node/126351"]]
  },
  {
    n: 5, slug: "the-country-that-closed", out: "2027-01-27", title: "The country that voted itself out of existence", short: "Newfoundland",
    tease: "Newfoundland ran itself for 79 years. Then it couldn't pay the interest.",
    sky: "#5aa9d6", cover: { sky: ["#5aa9d6", "#e8f3f7"], sea: "#1b4965", p: ["houses", "snow", "dock", "theo"] },
    beats: [
      { w: "Before 1932", h: "A small country on the edge of the Atlantic", p: "Before it was part of Canada, Newfoundland ran itself. It had its own prime minister, its own parliament, and a railway that lost money every year.", s: { sky: ["#5aa9d6", "#e8f3f7"], sea: "#1b4965", p: ["houses", "dock", "theo"] } },
      { w: "1932", h: "65 cents of every dollar", p: "Then the Depression hits. Newfoundland owes about 100 million dollars. The interest alone eats around 65 percent of what the government collects. There are riots outside the parliament building.", s: { sky: ["#e9553b", "#f7a072"], ground: "#1b4965", p: ["stacks:35:65:35% for the country:65% for the lenders", "theo"] } },
      { w: "Late 1932", h: "The government plans to pay less", p: "So the government decides to pay only part of what it owes. Britain and Canada step in with money for the next payment. There is one condition. A royal commission will decide the country's future.", s: { sky: ["#1c2f5c", "#6b4c86"], ground: "#16324a", p: ["moon", "court", "snow", "theo"] } },
      { w: "October 1933", h: "The answer: stop governing yourselves", p: "The commission says Newfoundland should give up self-government until it can support itself. In return, Britain will guarantee the debt at a lower interest rate.", s: { sky: ["#ffb648", "#ffe3a0"], ground: "#1b4965", p: ["paper:REPORT", "theo"] } },
      { w: "1933 to 1934", h: "Parliament votes to close", p: "And the parliament agrees. In February 1934, after 79 years, elected government ends. A commission of appointed officials takes over.", s: { sky: ["#5aa9d6", "#e8f3f7"], ground: "#c9dbe4", p: ["courtshut", "snow", "theo"] } },
      { w: "1934 to 1949", h: "The lenders were paid", p: "Many people welcomed it. They had lost faith in their politicians. But self-government never came back. In 1949 Newfoundland joined Canada.", s: { sky: ["#ff6b4a", "#ffb27a"], sea: "#1b4965", p: ["sun", "houses", "dock", "theo"] } }
    ],
    ask: "Would you give up your vote to clear the debt?", iso: null, country: null,
    src: [["Heritage Newfoundland and Labrador, The Amulree Commission", "https://www.heritage.nf.ca/law/amulree.html"], ["Heritage Newfoundland and Labrador, Canada and the Newfoundland Crisis", "https://www.heritage.nf.ca/articles/politics/economic-crisis-1929-1934.php"], ["Hansard, House of Commons, 7 December 1933", "https://api.parliament.uk/historic-hansard/commons/1933/dec/07/newfoundland-money"]]
  },
  {
    n: 6, slug: "monaco-v-mississippi", out: "2027-02-03", title: "The day Monaco tried to sue Mississippi", short: "Monaco v. Mississippi",
    tease: "One is a tiny principality. The other is a state that decided not to pay.",
    sky: "#ff8fa3", cover: { sky: ["#ff8fa3", "#ffe0c2"], sea: "#1a6f8f", p: ["sun", "palace", "dock", "theo"] },
    beats: [
      { w: "1838", h: "Mississippi starts a bank", p: "In 1838 Mississippi sells 5 million dollars of bonds to start a bank. In less than two years, the bank is hopelessly insolvent.", s: { sky: ["#ffb648", "#ffe3a0"], ground: "#3f5b2e", p: ["sun", "bank", "theo"] } },
      { w: "The 1840s", h: "The state says no", p: "The state stops paying, and then refuses to pay at all. Its own supreme court disagrees. It makes no difference. In 1890 Mississippi writes the refusal into its constitution.", s: { sky: ["#e9553b", "#f7a072"], ground: "#3f5b2e", p: ["paper:UNPAID", "theo"] } },
      { w: "1933", h: "Enter Monaco", p: "Lenders can't sue a state without its permission. But maybe another country could. So some of the old bonds, about 100,000 dollars' worth, are given to Monaco. As a gift.", s: { sky: ["#ff8fa3", "#ffe0c2"], sea: "#1a6f8f", p: ["sun", "palace", "dock", "theo"] } },
      { w: "1934", h: "A principality at the Supreme Court", p: "Monaco asks the United States Supreme Court to hear the case. The bonds are close to a hundred years old.", s: { sky: ["#35a7c4", "#c9eef0"], ground: "#07404d", p: ["court", "theo"] } },
      { w: "21 May 1934", h: "The answer is no", p: "The court says no, and it is unanimous. A foreign country can't sue an American state either, unless the state agrees to it. Mississippi doesn't agree to it.", s: { sky: ["#1c2f5c", "#6b4c86"], ground: "#07404d", p: ["moon", "court", "theo"] } },
      { w: "Since then", h: "Still on the books", p: "Mississippi's argument was that the bonds were sold illegally, so the people never owed the money. The lenders' argument was that the state took the money and kept it.", s: { sky: ["#ff6b4a", "#ffb27a"], ground: "#3f5b2e", p: ["paper:UNPAID", "theo"] } }
    ],
    ask: "If nobody can make you pay, is it still a debt?", iso: null, country: null,
    src: [["Principality of Monaco v Mississippi, 292 U.S. 313 (1934)", "https://caselaw.findlaw.com/court/us-supreme-court/292/313.html"], ["Encyclopedia.com, Repudiation of State Debts", "https://encyclopedia.com/history/dictionaries-thesauruses-pictures-and-press-releases/repudiation-state-debts"], ["Time, on Monaco's bonds", "https://content.time.com/time/magazine/article/0,9171,746585,00.html"], ["Time, on the Union Bank", "https://content.time.com/time/magazine/article/0,9171,741005,00.html"]]
  }
];

/** Today in London, YYYY-MM-DD: the day a story goes up. */
export const londonDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
export const outStories = (day = londonDay()) => STORIES.filter((s) => s.out <= day).sort((a, b) => b.n - a.n);
export const comingStories = (day = londonDay()) => STORIES.filter((s) => s.out > day);
export const longDate = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
