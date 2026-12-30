/**
 * Archive photographs (Dark Americana, 30 Dec). Shown where a story has no picture of its own, or one too small for
 * the space. All are in the public domain (Library of Congress and US government photographers; Steichen's Flatiron,
 * 1904), graded warm and faded. They are never presented as pictures of the news: the credit says what they show.
 */
export const ARCHIVE = [
  ["train", "Two railwaymen beside a locomotive. Jack Delano, 1943", "50% 34%"],
  ["chicago", "Chicago over the freight yards. Jack Delano, 1943", "42% 42%"],
  ["yard", "A switchman in a rail yard. Jack Delano, 1943", "35% 50%"],
  ["noon", "A factory worker at noon. Alfred Palmer, 1942", "50% 22%"],
  ["engine", "An aircraft mechanic. Alfred Palmer, 1942", "58% 45%"],
  ["dome", "Finishing a bomber's glass nose. Alfred Palmer, 1942", "58% 40%"],
  ["tower", "New York by night. Samuel Gottscho, 1933", "50% 30%"],
  ["bridge", "A street below the bridge, New York. Samuel Gottscho, 1930s", "50% 40%"],
  ["flatiron", "The Flatiron in fog. Edward Steichen, 1904", "50% 45%"]
].map(([k, credit, pos]) => ({ src: `/archive/${k}.jpg`, credit, pos }));

/** The same story always gets the same photograph; `skip` keeps neighbours different. */
export function archiveFor(key, i = 0) {
  let h = 0;
  for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ARCHIVE[(h % 3 + i * 2) % ARCHIVE.length];
}
