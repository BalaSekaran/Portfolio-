// One walk through the pavilion. Camera stops (z) are written on the page as
// data-z; the scene places its objects relative to the same numbers, so the
// thing a card talks about is in view while the card is on screen.

export const CAM = {
  hero: 40,
  about: -16,
  expertise: -64,
  now: -120,
  before: -152,
  work: [-192, -224, -256, -288, -320],
  more: -352,
  contact: -376,
} as const;

/** How dark the world is at each stop: 0 daylight, 1 night. */
export const DARK = {
  hero: 0.04,
  about: 0,
  expertise: 0,
  now: 0.08,
  before: 0.18,
  work: 0.94,
  more: 1,
  contact: 1,
} as const;

/** Where the camera looks sideways at a stop (x offset of the look target). */
export const LOOK = {
  now: 3.2,
  before: -3.2,
  workLeftCard: 3.6, // card on the left, screen on the right
  workRightCard: -3.6,
} as const;

export const FLOOR_WORDS: { text: string; z: number }[] = [
  { text: 'ABOUT', z: -26 },
  { text: 'EXPERTISE', z: -64 },
  { text: 'EXPERIENCE', z: -114 },
  { text: 'WORK', z: -178 },
  { text: 'CONTACT', z: -386 },
];

export const PORTAL_Z = -394;
export const CORRIDOR = { from: -12, to: -420, gap: 8 };
export const EXPERTISE_SPAN = { from: -54, to: -112 };

/** Featured work, in the order the page shows it. Even index: card left. */
export const FEATURED = [
  'investment-advisor-workspace',
  'retail-promotion-builder',
  'course-management-analytics',
  'emc-learner-reviews',
  'emc-main-website',
] as const;

export const screenPlacement = (i: number) => ({
  z: CAM.work[i] - 17,
  x: i % 2 === 0 ? 6.6 : -6.6,
});

export const workLook = (i: number) => (i % 2 === 0 ? LOOK.workLeftCard : LOOK.workRightCard);
