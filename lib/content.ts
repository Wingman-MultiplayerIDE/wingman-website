// All site copy and asset tables in one place. Product facts come from CLAUDE.md §1–§2 only.

export const site = {
  name: 'Wingman',
  url: 'https://wingman.dev', // TODO(owner): replace with the real production domain before launch
  contact: 'hello@wingman.dev', // TODO(owner): the address for rights questions; it must be a real inbox before launch
  title: 'Wingman · the multiplayer agentic IDE',
  description:
    'Wingman is the multiplayer agentic IDE. Your team and an AI agent, live in one session: reading the same plan, steering the same run, picking up where anyone left off.',
};

export const hero = {
  headline: ['Same room.', 'Same run.'],
  sub: 'Wingman is the multiplayer agentic IDE. Your team and an AI agent, live in one session: reading the same plan, steering the same run, picking up where anyone left off.',
};

export type HeroPrint = {
  slug: string; // /public/photos/<slug>-{640,1280,2560}.{webp,avif}
  alt: string;
  /** how the photograph is printed. GPU-only patterns: 8×8 Bayer, blue noise, a line screen */
  pattern: 'bayer' | 'noise' | 'lines';
  /** true: an RGB print (each channel dithered); false: two inks */
  rgb: boolean;
  ink: string;
  paper: string;
  /** headline colour over this print (its paper) */
  type: string;
};

// The hero's prints, in scroll order. Every photograph is natively landscape and fills the frame.
export const heroPrints: HeroPrint[] = [
  {
    slug: 'wave', pattern: 'noise', rgb: false, ink: '#121113', paper: '#F6E3D5', type: '#F6E3D5',
    alt: 'Aerial photograph of a breaking ocean wave, white foam over dark water.',
  },
  {
    slug: 'fisheye-city', pattern: 'bayer', rgb: false, ink: '#303B92', paper: '#F9E2C3', type: '#F9E2C3',
    alt: 'Fisheye photograph looking down on Manhattan in daylight, the towers bending toward a curved horizon.',
  },
  {
    slug: 'peaks', pattern: 'lines', rgb: false, ink: '#7D302F', paper: '#E38A5F', type: '#E38A5F',
    alt: 'Black and white photograph of a mountain range: snow peaks under cloud above dark ridges.',
  },
  {
    slug: 'infrared-tree', pattern: 'noise', rgb: true, ink: '#121113', paper: '#F6E3D5', type: '#F6E3D5',
    alt: 'Infrared photograph of a lone tree with crimson leaves on a magenta hillside.',
  },
];

export const posters = [
  { slug: 'embossed-infrared', title: 'Embossed Infrared' },
  { slug: 'topographic-interface', title: 'Futuristic Topographic Interface' },
  { slug: 'marble-moon', title: 'Glitched Marble Moon' },
  { slug: 'retro-glitch', title: 'Retro Glitch' },
  { slug: 'retro-futuristic-bust', title: 'Retro-Futuristic Bust' },
  { slug: 'retro-futuristic-poster', title: 'Retro-Futuristic Poster' },
  { slug: 'vintage-halftone', title: 'Vintage Halftone' },
  { slug: 'crimson-petal-orbit', title: 'Crimson Petal Orbit' },
  { slug: 'indigo-orbit-glitch', title: 'Indigo Orbit Glitch' },
  { slug: 'retro-futurist-marble', title: 'Retro-Futurist Marble' },
] as const;

export const posterSrc = (slug: string, w: 300 | 600 | 1200 = 600) => `/posters/${slug}-${w}.webp`;
export const photoSrc = (slug: string, w: 640 | 1280 | 2560, ext: 'webp' | 'avif' = 'webp') =>
  `/photos/${slug}-${w}.${ext}`;

// ── 02–10 ─────────────────────────────────────────────────────────────────────────────────
export const manifesto = {
  label: 'How Wingman works',
  text: 'In a risograph, every colour is its own pass through the press. The image only exists where the passes line up. Wingman works the same way: you, your team and the agent, printing one live run.',
};

export const sharedState = {
  title: 'Everyone sees the same frame.',
  body: 'The agent’s plan, every file diff and the terminal update for every person in the session, as they happen.',
  note: 'Illustrative session',
  // four beats of one run; all four panels advance on the same scroll tick
  plan: ['Read the failing test', 'Patch the date parser', 'Run the test suite', 'Check the preview'],
  diff: [
    { t: '-', s: 'const d = new Date(input)' },
    { t: '+', s: 'const d = parseISO(input)' },
    { t: '+', s: 'if (!isValid(d)) return null' },
    { t: ' ', s: 'return format(d, pattern)' },
  ],
  terminal: ['$ npm test', 'date.test.ts  6 tests', '6 passed', 'watching for changes'],
  preview: ['rebuilding', 'rebuilding', 'ready', 'ready'],
};

export const redirect = {
  title: 'Change course without starting over.',
  body: 'Anyone allowed can redirect the agent while it’s running. It keeps its place and carries on in the new direction.',
};

export const handoff = {
  title: 'Leave mid-thought. Someone else finishes the sentence.',
  body: 'The session lives on the server, so the next person picks it up with its full history.',
  note: 'Event count is illustrative',
};

export const presence = {
  title: 'Feel who’s in the room.',
  body: 'See who’s here and what they’re looking at.',
  ring: 'you · them · the agent · ',
  chips: [
    { who: 'you', what: 'reading the plan' },
    { who: 'them', what: 'src/lib/date.ts' },
    { who: 'the agent', what: 'terminal' },
  ],
};

export const budgets = {
  title: 'Every run has a ceiling.',
  body: 'Each session has turn and token limits. When a loop runs away, it stops where everyone can see it.',
  note: 'Values are illustrative',
  turns: 40,
  tokens: 200,
};

export const browser = {
  title: 'Opens in a tab. That’s the install.',
  body: 'Wingman runs in the browser. There’s nothing to download.',
};

// "Six things on the table": what is actually in a Wingman session. CLAUDE.md facts only.
export const table = {
  title: 'Six things on the table.',
  body: 'Everything in a Wingman session, in front of everyone in it.',
  things: [
    {
      kind: 'contours',
      photo: 'orbit-eleuthera',
      alt: 'Eleuthera in the Bahamas seen from orbit: a thin island curving around pale turquoise shallows.',
      title: 'The plan',
      text: 'The agent writes its plan first. Everyone in the session sees it take shape in real time.',
    },
    {
      kind: 'riso',
      photo: 'orbit-city-lights',
      alt: 'City lights spread across the dark Earth at night, seen from the International Space Station.',
      title: 'The editor',
      text: 'Monaco, with Yjs co-editing. Several people type in the same file while the agent writes beside them.',
    },
    {
      kind: 'ascii',
      photo: 'supercomputer-aisle',
      alt: 'A long aisle between rows of supercomputer cabinets with honeycomb doors.',
      title: 'The terminal',
      text: 'xterm.js, wired to the sandbox. Output streams to everyone in the room at once.',
    },
    {
      kind: 'crt',
      photo: 'orbit-aurora',
      alt: 'The aurora australis swirling in green over a cloudy Pacific Ocean, seen from orbit.',
      title: 'The live preview',
      text: 'The running app sits in a preview frame beside the code, in the same session.',
    },
    {
      kind: 'infrared',
      photo: 'orbit-sunrise-clouds',
      alt: 'An orbital sunrise breaking above the clouds, with the atmosphere glowing blue at the horizon.',
      title: 'The cloud sandbox',
      text: 'One Firecracker microVM per live session, held by the server. It pauses and resumes with its memory intact.',
    },
    {
      kind: 'fisheye',
      photo: 'orbit-noctilucent',
      alt: 'Noctilucent clouds glowing in a thin blue band above Earth after sunset, seen from orbit.',
      title: 'Your choice of model',
      text: 'Gemini, Claude, GPT or an OpenRouter model. Each person picks their own; it applies only to their own runs.',
    },
  ],
} as const;

export const footer = {
  title: 'Pull up a chair.',
  /** the site's one call to action (header); the footer links to it as Launch */
  cta: 'Save a seat',
  /** the rights note under the index; the contact address follows it */
  notice:
    'Photographs are from Unsplash (free to use) and NASA (public domain); the typefaces are free fonts. Wingman claims no rights in them. If something here is yours and you want it credited or taken down, write to',
};

// TODO(owner): the four perks are launch promises written for you to confirm or change.
export const soon = {
  title: 'The room opens soon.',
  body: 'Wingman is in private build. Leave your email and we’ll hold your seat.',
  perksTitle: 'Pre-register and you get',
  perks: [
    'A seat in the private beta, before the public launch.',
    'Founding-member pricing when plans go live.',
    'Bonus agent credits in your first month.',
    'A direct line to the two people building it.',
  ],
  emailLabel: 'Work email',
  teamLabel: 'Team size',
  teamAny: 'Choose one (optional)',
  firstLabel: 'What would you build first? (optional)',
  firstPlaceholder: 'A side project, a client app, our internal tools…',
  submit: 'Hold my seat',
  sending: 'Holding your seat…',
  consent: 'We’ll only email you about Wingman’s launch. One click to leave the list.',
  thanks: 'Your seat is held.',
  thanksBody: 'We’ll write to you when the room opens.',
  /** the one extra line on the thank-you state when the email was already on the list */
  already: 'You’re already on the list.',
  /** shown under the field it is about */
  fieldErrors: {
    email: 'Enter an email address like name@company.com.',
    team_size: 'Choose one of the team sizes.',
    build_first: 'Keep this under 500 characters.',
  },
  slowDown: 'Too many tries. Give it a few minutes.',
  /** "…Try again, or [email us]." The link goes to site.contact. */
  failed: { before: 'That didn’t go through. Try again, or ', link: 'email us', after: '.' },
  alt: 'Aerial photograph of a mountain ridge, autumn forest rolling under a snow-dusted summit.',
};

// Prices are not decided: nothing here states one. Only the differences CLAUDE.md records.
export const plans = {
  title: 'Pick your seat.',
  note: 'Plans may change before launch.',
  tiers: [
    { name: 'Free', price: 'Free at launch', lead: 'Includes', points: ['Up to 2 teams', 'Up to 3 publishes a week'] },
    { name: 'Pro', price: 'Price announced at launch', lead: 'Adds', points: ['GitHub push, pull and import', 'ZIP export', 'Custom domains', 'Removing the Wingman badge'] },
    { name: 'Enterprise', price: 'Talk to us', lead: 'Includes', points: ['Everything in Pro'] },
  ],
} as const;

export const notFound = {
  title: 'This page didn’t print.',
  body: 'The press missed this one. Everything else is on the front page.',
  cta: 'Back to the front page',
};
