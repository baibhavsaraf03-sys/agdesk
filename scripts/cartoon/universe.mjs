/**
 * The Fix Theo universe (26 Dec, owner: "think of an entire Theo universe created for these videos,
 * like a dupe New York with all 6 boroughs", plus random side plots and every scene somewhere new).
 * Everything here is invented. The writer gets a short version every day (`universeBrief`), today's
 * random side plot (`plotFor`, fixed per day so a redo writes the same day), and the places it may
 * use, each tied to a 3D set in kit3d.js.
 */

export const CITY = "Nova York";

/** The six boroughs. `places` are the 3D sets that stand in for each spot. */
export const BOROUGHS = [
  { name: "Mantown", like: "Manhattan", vibe: "glass towers, finance bros, $9 lattes, yellow cabs that never stop for Theo",
    spots: [
      { place: "store", name: "Cell City on Canal Avenue", what: "the phone store where Theo works; his manager Gary runs it like a submarine" },
      { place: "cafe", name: "Bean There", what: "the coffee shop next door; Nico the barista has never once spelled Theo's name right" },
      { place: "street", name: "Canal Avenue at rush hour", what: "honking, steam from the grates, a man selling umbrellas whatever the weather" }
    ] },
  { name: "Brookside", like: "Brooklyn", vibe: "walk-ups, murals, run clubs, everyone has a podcast",
    spots: [
      { place: "room", name: "the 4th-floor walk-up on Halsey Row", what: "Theo and Dev's flat above the deli: one radiator, the ramen tower" },
      { place: "street", name: "Tito's 24H Deli", what: "the bodega downstairs; Tito films every sandwich he makes and yells 'WE BUILD IT!'; Mortgage the bodega cat sleeps on the bread" },
      { place: "cafe", name: "Kalighat Chai Co.", what: "the Bengali chai bar with clay cups, $6 cardamom chai and a queue of people in tote bags; Maya's favourite" },
      { place: "park", name: "Proposal Park", what: "the big park; somebody is always proposing, Theo is always in the photo by accident" }
    ] },
  { name: "Queensgate", like: "Queens", vibe: "the best food in the city, seven languages on one block, Maya's family's street",
    spots: [
      { place: "grocery", name: "Fresh Mart on 74th", what: "where Maya's mom shops; the free sample lady knows Theo by name" },
      { place: "street", name: "Desai family's block", what: "Maya's parents' house, the aunties' porch with full surveillance coverage" },
      { place: "street", name: "Mr. Ahmed's chicken over rice cart", what: "the halal cart on the corner; white sauce, red sauce, and life advice" }
    ] },
  { name: "The Bronck", like: "the Bronx", vibe: "the Bowl stadium, the elevated train, Theo's mom's apartment, where he grew up",
    spots: [
      { place: "gym", name: "Iron Bronck", what: "the gym; Coach Brenda calls everyone 'champ' in a threatening way" },
      { place: "street", name: "under the elevated train", what: "Theo's old block; his brother Leo, 19, runs a new side hustle here every week" },
      { place: "park", name: "the courts by the Bowl", what: "pickup basketball; Theo has never won a game" }
    ] },
  { name: "Statton Island", like: "Staten Island", vibe: "the ferry, lawns, the mall, Uncle Ray's car lot",
    spots: [
      { place: "street", name: "the ferry terminal", what: "the free ferry; it has left without Theo three times" },
      { place: "grocery", name: "the Statton Mall food court", what: "where Uncle Ray takes everyone 'for a talk'" },
      { place: "park", name: "the waterfront lawn", what: "a view of the whole city and every bad decision in it" }
    ] },
  { name: "Gilded Isle", like: "a sixth borough that only billionaires live on", vibe: "private island, yachts, members' clubs, a toll bridge Theo cannot afford",
    spots: [
      { place: "cafe", name: "the Harbour Club", what: "a members' club with a $40 espresso; the groom's family, the Malhotras, own the table by the window" },
      { place: "park", name: "the Malhotra lawn", what: "a lawn with its own staff; Theo is not sure where to stand" },
      { place: "store", name: "a boutique with no prices", what: "if you have to ask, Theo has to leave" }
    ] }
];

/** People who turn up anywhere. The writer may use them in the narration (they have no 3D model). */
/** Nova York classics: invented stand-ins for the things every New Yorker knows. */
export const LANDMARKS = [
  "Centre Green, the giant park in the middle of Mantown",
  "Glow Square, the billboard crossroads full of tourists and a guy in his underwear playing banjo for tips",
  "the Emperor Building",
  "the Lady of the Harbour, a giant green statue",
  "the Brookside Bridge, walked by every influencer at sunrise",
  "Cony Beach boardwalk and the Thunderbolt roller coaster",
  "Joey's 99-cent slice, which is now $1.75",
  "Levin's Deli, pastrami sandwiches the size of a baby",
  "the Mr. Melty ice cream truck and its song that never stops",
  "Slice Rat, a rat famous for dragging a whole slice down the subway stairs",
  "the chess hustlers in Arch Square Park",
  "'SHOWTIME!' dancers on the Q train",
  "a bagel spot where scallion cream cheese is a personality",
  "alternate-side parking, Nova York's real boss"
];

export const EXTRAS = [
  "Nico, the Bean There barista, who writes 'Teo', 'Thor' or 'Theodore?' on every cup",
  "Gary, Theo's manager at Cell City, who texts 'per my last text' at 6am",
  "Tito, who owns Tito's 24H Deli under Theo's flat: films every order for his followers, shouts 'WE BUILD IT!' over the grill, calls everyone 'my guy', and his chopped cheese, 'the Tito Special', is $8.50 and worth it",
  "Mortgage, the tuxedo bodega cat, who sleeps on the bread, narrates the whole show and somehow turns up wherever Theo is",
  "Mr. Ahmed, whose chicken over rice cart is the best $9 in Mantown; he has seen Theo at 3am more times than Maya has",
  "the barista at Kalighat Chai Co., who judges anyone who asks for oat milk in a clay cup",
  "Kevin, one specific pigeon who has robbed Theo four times",
  "Leo, Theo's brother, 19, a new side hustle every week, each worse than the last",
  "Coach Brenda at Iron Bronck",
  "Uncle Ray, who sells used cars on Statton Island and gives financial advice nobody asked for",
  "Maya's parents, Sunil and Meera Desai, who live in Queensgate; Meera feeds Theo until he cannot move",
  "Nani, Maya's grandmother, who has heard about Theo for a year and is not yet convinced",
  "Anjali, Maya's cousin, the bride; Arjun Malhotra, the groom, heir to a shipping fortune on Gilded Isle"
];

/** Random side plots: one is dropped into each episode, alongside the money story. */
export const PLOTS = [
  "Nico writes a new wrong name on Theo's cup and Theo starts going by it",
  "Kevin the pigeon steals Theo's receipt, and with it the proof of the decision",
  "Gary calls a 6am 'mandatory huddle' at Cell City for a two-person team",
  "Theo gets stuck in a revolving door in Mantown during the most important call of the day",
  "Leo launches a side hustle selling 'vintage' phone chargers that are just Theo's old chargers",
  "Mortgage the deli cat goes missing and the whole block forms a search party",
  "Theo accidentally joins a Brookside run club and is too proud to leave",
  "a stranger recognises Theo as 'the guy from that video' and he has no idea which one",
  "Tito puts Theo in charge of the bodega 'for one minute', leaves for an hour, and films the whole thing for his followers",
  "a tourist asks Theo for directions and he confidently sends them to Statton Island",
  "Theo enters a hot dog eating contest under the elevated train to win $50",
  "Maya's dad texts 'call me' with no context and Theo spirals for the whole episode",
  "the Statton ferry leaves without Theo for the fourth time",
  "Theo locks himself out on the fire escape in his towel",
  "a fitness influencer at Iron Bronck films Theo by accident and he goes semi-viral for the wrong reason",
  "a blackout hits Brookside and Theo has to do the whole day on 3% battery",
  "Theo gets in the wrong car and rides halfway to the Bronck before anyone speaks",
  "the landlord announces a surprise inspection and the ramen tower has to be hidden",
  "Uncle Ray tries to sell Theo a car with no doors as 'a convertible'",
  "the free sample lady at Fresh Mart cuts Theo off: he has had eleven",
  "Theo is sure his phone is listening to him, so he starts whispering at it",
  "Dev's mysterious girlfriend, whom nobody has met, sends Theo a message",
  "Theo is mistaken for a Gilded Isle valet and parks a very expensive car",
  "a street magician in Mantown makes Theo's debit card disappear, possibly for real",
  "Theo tries to prove he can cook and sets off every smoke alarm on Halsey Row",
  "Coach Brenda bets Theo he can't do one pull-up; the stakes escalate",
  "Theo gets a parking ticket on a bike",
  "Leo needs a co-signer for 'a business', which is a lemonade stand with a logo"
];

/** One side plot per day, the same every time that day is written. */
export function plotFor(season, day) {
  const i = (season * 31 + day * 17) % PLOTS.length;
  return PLOTS[i];
}

/** Places the writer may pick per line, with the 3D set behind each. */
export const PLACE_SETS = ["room", "cafe", "store", "street", "grocery", "gym", "park"];

export function universeBrief() {
  return `The show is set in ${CITY}, an invented copy of New York with six boroughs: ` +
    BOROUGHS.map((b) => `${b.name} (like ${b.like}: ${b.vibe}; spots: ${b.spots.map((s) => `${s.name} [place: ${s.place}]`).join(", ")})`).join("; ") +
    `. Recurring people (narrated, they have no model on screen): ${EXTRAS.join("; ")}. City classics to drop in: ${LANDMARKS.join("; ")}.`;
}

/* ---------------- The wedding (Season 3, days 13 to 17) ----------------
 * Owner: "plan out the Indian wedding in India and everything it needs to look like a massive massive
 * multi million dollar wedding". The groom's family pays for all of it; Theo is a guest on a phone-shop
 * salary, which is the joke. The figures below are the Malhotras' (flavour, allowed in the script);
 * Theo's own costs still come from the money engine. Jokes are on Theo, never on the culture. */
export const WEDDING = {
  venue: "the Chandni Lake Palace in Jaipur, a white and gold palace hotel on a lake, booked out for the whole week",
  scale: ["a $6 million wedding paid for by the Malhotras", "800 guests", "two chartered jets for the family", "50,000 marigolds", "10,000 roses", "200 chandeliers", "a 60-piece brass band", "a 300-drone light show"],
  days: {
    13: { place: "palace", say: "Arrival and mehndi at the Chandni Lake Palace. Two chartered jets of Malhotras land; Theo arrives after 22 hours and a layover. 40 henna artists in the courtyard; one draws a tiny calculator on Theo's hand." },
    14: { place: "palace", say: "Sangeet night in a marquee the size of a stadium, an LED wall, a famous singer flown in, a 300-drone light show spelling Anjali and Arjun in the sky, and the cousins' group dance. Theo has rehearsed for six weeks and forgets everything." },
    15: { place: "wedding", say: "The Taj Mahal day. The Malhotras go in a convoy of vintage cars; Theo and Maya take the train." },
    16: { place: "palace", say: "The wedding. Arjun arrives on a white horse with a 60-piece brass band, dhol players and fireworks over the lake; Theo dances in the baraat for 40 minutes without stopping. The ceremony is on a floating mandap covered in 50,000 marigolds and 10,000 roses." },
    17: { place: "palace", say: "The reception under 200 chandeliers, a sweets table 30 feet long, a 14-course dinner. Nani finally meets Theo." }
  }
};
export const WEDDING_NUMS = ["$6 million", "800", "22", "40", "300", "six", "50,000", "10,000", "60", "200", "30", "14"];
