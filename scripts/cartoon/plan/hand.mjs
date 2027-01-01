/**
 * Season 3 days written out by hand (1 Jan 2027), because they matter too much to leave to the writer:
 * the proposal, the wedding and the last part. Used as they stand. Same shape as the writer's answer.
 */
const n = (place, say, face = "neutral", mface = "neutral", more = {}) => ({ who: "narr", scene: "couple", place, say, face, mface, pose: "idle", mpose: "idle", ...more });
const t = (place, say, face = "worried", mface = "happy", more = {}) => ({ who: "theo", scene: "couple", place, say, face, mface, pose: "idle", mpose: "idle", ...more });
const m = (place, say, face = "worried", mface = "happy", more = {}) => ({ who: "maya", scene: "couple", place, say, face, mface, pose: "idle", mpose: "idle", ...more });
const hush = (place, say, face, mface, hold = 4) => ({ who: "narr", scene: "couple", place, say, silent: true, hold, face, mface, pose: "idle", mpose: "idle" });

export const HAND = {
  77: {
    mood: "rain",
    hook: [n("park", "I asked her one question that night. She answered a different one first.", "worried", "neutral", { hl: ["question"] })],
    story: [
      n("park", "I was soaked. My shoes were full of the city. In my pocket was a small velvet box.", "worried"),
      n("park", "I had practised a speech for three weeks. It was gone.", "shock", "neutral", { hl: ["gone"] }),
      n("park", "So I just opened the velvet box.", "worried", "shock", { drop: true }),
      m("park", "That's Nani's ring.", "worried", "shock"),
      n("park", "She knew it before I said a word. And then I couldn't stop talking."),
      n("street", "I told her the first ring I wanted was $4,800. That I nearly signed for it, in small payments.", "worried", "shock"),
      n("street", "I told her about the money I moved. And the line on the screen I hid with my thumb.", "sad", "worried", { hl: ["hid"] }),
      t("street", "This one cost me $85. To make it fit.", "worried", "neutral"),
      m("street", "You hid it with your thumb?", "worried", "smug"),
      n("park", "She started to laugh. And then she was crying. And so was I.", "happy", "happy", { hl: ["crying"] }),
      hush("park", "Theo kneels in the rain, holding up the velvet box. Maya covers her mouth.", "sad", "happy", 5),
      n("park", "I hadn't even asked yet. She said yes to the thumb, and the lie, and the wet shoes. She said yes to all of it.", "happy", "happy", { hl: ["yes"] }),
      t("park", "I had a speech.", "happy", "happy"),
      m("park", "I know. Ask me anyway.", "happy", "happy", { drop: true })
    ],
    cliff: [n("street", "We called everyone. My mom always picks up on the first ring. That night, she didn't.", "worried", "worried", { hl: ["didn't"] })]
  },
  161: {
    mood: "gold",
    hook: [n("park", "I wrote one page for the most important day of my life. I never read it.", "worried", "neutral", { hl: ["never"] })],
    story: [
      n("park", "Ninety chairs, carried down the avenue by people who didn't have to. Leo had the ring. It was older than all of us.", "happy"),
      n("park", "And Dev stood beside me, in a suit and that red cap.", "happy"),
      { who: "dev", scene: "dev", place: "park", say: "Breathe, mate. You look like a parking ticket.", face: "worried", mface: "smug", pose: "idle", mpose: "idle" },
      n("park", "In the last row, a man with my eyes stood up. My father. He didn't wave. He just stood there.", "worried", "neutral", { hl: ["father"] }),
      n("park", "My mom had hung the paper star over the bandstand. It was mended with gold thread.", "neutral", "neutral"),
      n("park", "And then the music started. And there was Maya.", "shock", "happy", { drop: true, hl: ["maya"] }),
      hush("park", "Maya walks up the aisle under the paper star. Theo forgets to breathe.", "sad", "happy", 5),
      n("park", "I took out the page. My hands were shaking so hard the words wouldn't hold still.", "worried", "happy", { hl: ["shaking"] }),
      n("park", "So I folded it up, and put it back in my pocket.", "neutral", "worried"),
      t("park", "I used to think I had nothing.", "worried", "happy"),
      n("park", "I told her I used to check what I had left, every single day. And every day, I left her off the list.", "happy", "happy", { drop: true }),
      m("park", "You're doing fine.", "happy", "happy"),
      n("park", "I had to stop twice. Nobody minded. I never needed the page. I'd been saying it to her all year.", "happy", "happy", { hl: ["never"] })
    ],
    cliff: [n("park", "Then somebody in the front row started to drum.", "shock", "happy")]
  },
  163: {
    mood: "moon",
    hook: [n("park", "A year ago I checked my balance 5 times a day. Tonight somebody asked me what was left. And I didn't look.", "neutral", "neutral", { hl: ["didn't"] })],
    story: [
      n("park", "Everyone had gone home. Ninety empty chairs. One paper plate going round in the wind.", "neutral"),
      n("park", "We sat on the bandstand steps with our shoes off, and the paper star between us.", "happy", "happy"),
      n("street", "I thought about that first morning. I had $4.12. I was so sure that was who I was.", "worried", "neutral", { hl: ["sure"] }),
      n("store", "I thought about a brass key. And a cardboard box. And a tiny silver screwdriver.", "neutral"),
      n("room", "I thought about my mom, doing sums in the kitchen, telling me she'd already eaten.", "sad", "neutral", { hl: ["mom"] }),
      n("park", "I was never as broke as I believed. And I was never on my own. I got both of those wrong.", "worried", "happy", { hl: ["never", "wrong"] }),
      m("park", "So how much have we got left?", "neutral", "smug", { drop: true }),
      n("park", "My hand went to my pocket. The way it always had.", "worried", "neutral"),
      hush("park", "Theo looks at Maya, and at the lights, and leaves his phone where it is.", "happy", "happy", 5),
      t("park", "Enough.", "happy", "happy", { drop: true }),
      n("park", "There was an old man sweeping the park. I gave him $5 and the last of the cake.", "happy", "happy"),
      n("street", "I never did look. I already knew the answer. She was holding my hand.", "happy", "happy", { hl: ["holding"] })
    ],
    cliff: [n("street", "And we walked home, the long way, with the paper star.", "happy", "happy", { hl: ["home"] })]
  }
};
