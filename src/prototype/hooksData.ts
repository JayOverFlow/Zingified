// Shared in-memory data & types for the Lesson Hooks prototype (Issue #11).
// Hooks live Teacher-wide (playable in any Class), while the active Class provides
// the Roster for the optional First Guesser Point award at the Reveal.

export type ToolId =
  | 'roster'
  | 'picker'
  | 'groups'
  | 'timer'
  | 'leaderboard'
  | 'hooks'

export interface ToolDef {
  id: ToolId
  label: string
  shortLabel: string
}

export const TOOLS: ToolDef[] = [
  { id: 'roster', label: 'Roster & Attendance', shortLabel: 'Roster' },
  { id: 'picker', label: 'Name Picker', shortLabel: 'Picker' },
  { id: 'groups', label: 'Group Maker', shortLabel: 'Groups' },
  { id: 'timer', label: 'Timer', shortLabel: 'Timer' },
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Board' },
  { id: 'hooks', label: 'Lesson Hooks', shortLabel: 'Hooks' },
]

export type AvatarKey =
  | 'beanie'
  | 'glasses'
  | 'curly'
  | 'cap'
  | 'braids'
  | 'stars'

export interface Student {
  id: string
  name: string
  avatar: AvatarKey
}

export type AttendanceException = 'absent' | 'late'

export interface PointAward {
  id: string
  studentId: string
  amount: number
  at: string
  source: 'hook' | 'quick'
  note?: string
}

export interface ClassRecord {
  id: string
  name: string
  students: Student[]
  attendanceToday: Record<string, AttendanceException>
  pointAwards: PointAward[]
}

export type HookFormat =
  | 'mystery-zoom'
  | 'emoji-rebus'
  | 'clue-drop'
  | 'odd-wyr'

export type HookSubject =
  | 'Science'
  | 'Math'
  | 'History'
  | 'English'
  | 'Geography'
  | 'General'

export type BuiltInSceneId =
  | 'water-cycle'
  | 'volcano'
  | 'solar-system'
  | 'fraction-pizza'

export interface HookBase {
  id: string
  format: HookFormat
  subject: HookSubject
  teaserLabel: string // Spoiler-safe label for projector browsing
  lessonTitle: string // Secret answer revealed at the finale
  revealSubtext: string // Optional 1-line lesson intro shown on Reveal
  createdAt: string
  timesPlayed: number
}

export interface MysteryZoomHook extends HookBase {
  format: 'mystery-zoom'
  sceneId: BuiltInSceneId
  customImageDataUrl?: string
  zoomMode: 'both' | 'zoom' | 'pixelate'
  focalX: number // 0..100 %
  focalY: number // 0..100 %
  steps: number // 3..5 steps before full reveal
}

export interface EmojiRebusHook extends HookBase {
  format: 'emoji-rebus'
  emojis: string[] // 2..6 emojis
  revealMode: 'one-by-one' | 'all-at-once'
  hint: string
}

export interface ClueDropHook extends HookBase {
  format: 'clue-drop'
  clues: string[] // 2..5 clues, vague -> obvious
}

export interface OddWyrHook extends HookBase {
  format: 'odd-wyr'
  subMode: 'odd-one-out' | 'would-you-rather'
  prompt: string
  options: string[] // 4 for odd-one-out, 2 for would-you-rather
  oddIndex?: number // 0..3 for odd-one-out
  whyNote: string
}

export type HookItem =
  | MysteryZoomHook
  | EmojiRebusHook
  | ClueDropHook
  | OddWyrHook

export type HookDraft =
  | Omit<MysteryZoomHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<EmojiRebusHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<ClueDropHook, 'id' | 'createdAt' | 'timesPlayed'>
  | Omit<OddWyrHook, 'id' | 'createdAt' | 'timesPlayed'>

export interface FormatMeta {
  id: HookFormat
  label: string
  shortLabel: string
  tagline: string
  accentBg: string
  accentText: string
  accentTint: string
  storageNote: string
}

export const HOOK_FORMATS: FormatMeta[] = [
  {
    id: 'mystery-zoom',
    label: 'Mystery Zoom',
    shortLabel: 'Mystery Zoom',
    tagline: 'Zoomed / pixelated image slowly clears up',
    accentBg: '#2563EB',
    accentText: '#FFFFFF',
    accentTint: '#EFF6FF',
    storageNote: 'Needs IndexedDB (or compressed blob) for uploaded images',
  },
  {
    id: 'emoji-rebus',
    label: 'Emoji Rebus',
    shortLabel: 'Emoji Rebus',
    tagline: 'Emoji puzzle tiles that hint at today’s lesson',
    accentBg: '#7C3AED',
    accentText: '#FFFFFF',
    accentTint: '#F5F3FF',
    storageNote: 'Tiny JSON text in localStorage',
  },
  {
    id: 'clue-drop',
    label: 'Clue Drop',
    shortLabel: 'Clue Drop',
    tagline: 'Up to 5 clues from vague to obvious',
    accentBg: '#0D9488',
    accentText: '#FFFFFF',
    accentTint: '#F0FDFA',
    storageNote: 'Tiny JSON text in localStorage',
  },
  {
    id: 'odd-wyr',
    label: 'Odd One Out / WYR',
    shortLabel: 'Odd / WYR',
    tagline: 'Spark a 60-second debate before the Reveal',
    accentBg: '#E11D48',
    accentText: '#FFFFFF',
    accentTint: '#FFF1F2',
    storageNote: 'Tiny JSON text in localStorage',
  },
]

export const FORMAT_META_BY_ID: Record<HookFormat, FormatMeta> = {
  'mystery-zoom': HOOK_FORMATS[0],
  'emoji-rebus': HOOK_FORMATS[1],
  'clue-drop': HOOK_FORMATS[2],
  'odd-wyr': HOOK_FORMATS[3],
}

export const SUBJECTS: HookSubject[] = [
  'Science',
  'Math',
  'History',
  'English',
  'Geography',
  'General',
]

export function getHookStepCount(hook: HookItem): number {
  switch (hook.format) {
    case 'mystery-zoom':
      return Math.max(2, Math.min(5, hook.steps))
    case 'emoji-rebus':
      return hook.revealMode === 'all-at-once'
        ? hook.hint.trim()
          ? 2
          : 1
        : Math.max(1, hook.emojis.length) + (hook.hint.trim() ? 1 : 0)
    case 'clue-drop':
      return Math.max(1, hook.clues.filter((c) => c.trim().length > 0).length)
    case 'odd-wyr':
      return 1
  }
}

export const INITIAL_HOOKS: HookItem[] = [
  {
    id: 'hook-clue-solar',
    format: 'clue-drop',
    subject: 'Science',
    teaserLabel: 'Monday Warm-Up · 5 Clues',
    lessonTitle: 'The Water Cycle',
    revealSubtext:
      'Today we trace evaporation, condensation, and precipitation across Earth.',
    createdAt: '2026-12-10T08:00:00Z',
    timesPlayed: 3,
    clues: [
      'It has no beginning and no end, yet it happens right above your head.',
      'The Sun is the invisible engine that starts it every morning.',
      'It turns something you can swim in into something you cannot see.',
      'High in the sky, cold air turns it back into fluffy white shapes.',
      'When those shapes get too heavy, you reach for an umbrella!',
    ],
  },
  {
    id: 'hook-zoom-volcano',
    format: 'mystery-zoom',
    subject: 'Geography',
    teaserLabel: 'Earth Science Mystery #2',
    lessonTitle: 'Volcanoes & Plate Tectonics',
    revealSubtext:
      'How shifting tectonic plates build magma chambers and erupt into new land.',
    createdAt: '2026-12-11T08:00:00Z',
    timesPlayed: 2,
    sceneId: 'volcano',
    zoomMode: 'both',
    focalX: 50,
    focalY: 34,
    steps: 4,
  },
  {
    id: 'hook-emoji-photo',
    format: 'emoji-rebus',
    subject: 'Science',
    teaserLabel: 'Biology Emoji Puzzle',
    lessonTitle: 'Photosynthesis',
    revealSubtext:
      'How plants turn sunlight, water, and carbon dioxide into food and oxygen.',
    createdAt: '2026-12-11T09:30:00Z',
    timesPlayed: 4,
    emojis: ['☀️', '💧', '💨', '🌿', '🍬'],
    revealMode: 'one-by-one',
    hint: 'Every green leaf runs this recipe all day long.',
  },
  {
    id: 'hook-odd-planets',
    format: 'odd-wyr',
    subject: 'Science',
    teaserLabel: 'Space Debate Starter',
    lessonTitle: 'What Makes a Planet?',
    revealSubtext:
      'Exploring the three IAU rules for planets — and why Pluto was reclassified.',
    createdAt: '2026-12-12T08:00:00Z',
    timesPlayed: 1,
    subMode: 'odd-one-out',
    prompt: 'Which one does NOT belong — and why?',
    options: ['Mercury', 'Venus', 'Pluto', 'Mars'],
    oddIndex: 2,
    whyNote:
      'Pluto is a dwarf planet — it has not cleared other objects from its orbit!',
  },
  {
    id: 'hook-zoom-fractions',
    format: 'mystery-zoom',
    subject: 'Math',
    teaserLabel: 'Friday Math Teaser',
    lessonTitle: 'Equivalent Fractions',
    revealSubtext:
      'Why 1/2, 2/4, and 4/8 name the exact same share of a whole.',
    createdAt: '2026-12-12T10:15:00Z',
    timesPlayed: 1,
    sceneId: 'fraction-pizza',
    zoomMode: 'pixelate',
    focalX: 52,
    focalY: 50,
    steps: 4,
  },
  {
    id: 'hook-wyr-habitats',
    format: 'odd-wyr',
    subject: 'Science',
    teaserLabel: 'Quick Class Vote',
    lessonTitle: 'Extreme Habitats & Adaptation',
    revealSubtext:
      'How organisms survive crushing pressure, freezing cold, or zero air.',
    createdAt: '2026-12-13T08:00:00Z',
    timesPlayed: 0,
    subMode: 'would-you-rather',
    prompt: 'Would you rather live for a year...',
    options: [
      'In a dome on Mars',
      'In a lab on the Ocean Floor',
    ],
    whyNote:
      'Both places test survival limits — let’s see how living things adapt!',
  },
  {
    id: 'hook-emoji-gravity',
    format: 'emoji-rebus',
    subject: 'History',
    teaserLabel: 'History Mystery #1',
    lessonTitle: 'Ancient Greek Democracy',
    revealSubtext:
      'How citizens in Athens voted directly in the Assembly over 2,500 years ago.',
    createdAt: '2026-12-13T09:00:00Z',
    timesPlayed: 2,
    emojis: ['🏛️', '🗣️', '🗳️', '⚖️'],
    revealMode: 'all-at-once',
    hint: 'Born in Athens — the word means "rule by the people."',
  },
  {
    id: 'hook-clue-metaphor',
    format: 'clue-drop',
    subject: 'English',
    teaserLabel: 'Writing Workshop Hook',
    lessonTitle: 'Metaphors & Similes',
    revealSubtext:
      'Comparing two unlike things to paint vivid pictures in your reader’s mind.',
    createdAt: '2026-12-13T11:00:00Z',
    timesPlayed: 1,
    clues: [
      'Poets and songwriters sneak this into almost every chorus.',
      'It says one thing is another thing — even when that is literally impossible.',
      '“Time is a thief” is a famous example.',
      'Its close cousin always brings the words “like” or “as” to the party.',
    ],
  },
]

export const INITIAL_CLASSES: ClassRecord[] = [
  {
    id: 'class-5a',
    name: 'Grade 5 — Homeroom',
    students: [
      { id: 's1', name: 'Amara Patel', avatar: 'glasses' },
      { id: 's2', name: 'Mateo Cruz', avatar: 'cap' },
      { id: 's3', name: 'Lina Chen', avatar: 'braids' },
      { id: 's4', name: 'Noah Brooks', avatar: 'beanie' },
      { id: 's5', name: 'Zara Okafor', avatar: 'curly' },
      { id: 's6', name: 'Eliot Park', avatar: 'stars' },
      { id: 's7', name: 'Maya Santos', avatar: 'braids' },
      { id: 's8', name: 'Samir Haddad', avatar: 'glasses' },
      { id: 's9', name: 'Chloe Kim', avatar: 'stars' },
      { id: 's10', name: 'Theo Nguyen', avatar: 'cap' },
    ],
    attendanceToday: { s8: 'absent', s4: 'late' },
    pointAwards: [
      { id: 'a1', studentId: 's1', amount: 2, at: '2026-12-14T08:15:00Z', source: 'quick' },
      { id: 'a2', studentId: 's5', amount: 1, at: '2026-12-14T08:25:00Z', source: 'quick' },
    ],
  },
  {
    id: 'class-6b',
    name: 'Grade 6 — Science Lab',
    students: [
      { id: 'b1', name: 'Darius Cole', avatar: 'beanie' },
      { id: 'b2', name: 'Priya Nair', avatar: 'glasses' },
      { id: 'b3', name: 'Hana Sato', avatar: 'braids' },
      { id: 'b4', name: 'Lucas Silva', avatar: 'cap' },
      { id: 'b5', name: 'Freya Lind', avatar: 'stars' },
      { id: 'b6', name: 'Omar Farooq', avatar: 'curly' },
      { id: 'b7', name: 'Ruby Bennett', avatar: 'glasses' },
      { id: 'b8', name: 'Kofi Mensah', avatar: 'cap' },
    ],
    attendanceToday: { b4: 'absent' },
    pointAwards: [
      { id: 'a3', studentId: 'b2', amount: 2, at: '2026-12-14T09:10:00Z', source: 'quick' },
    ],
  },
]

export interface HooksContext {
  hooks: HookItem[]
  classes: ClassRecord[]
  activeClass: ClassRecord
  presentStudents: Student[]
  muted: boolean
  projectorFocus: boolean
  hideTitles: boolean
  lastEvent: string
  lastAward: {
    studentName: string
    amount: number
    hookTitle: string
    at: number
  } | null
  actions: {
    selectClass: (classId: string) => void
    toggleMute: () => void
    toggleProjectorFocus: () => void
    toggleHideTitles: () => void
    createHook: (hook: HookDraft) => HookItem
    updateHook: (hook: HookItem) => void
    deleteHook: (id: string) => void
    duplicateHook: (id: string) => HookItem | null
    markPlayed: (id: string) => void
    awardPoint: (studentId: string, amount: number, hookTitle: string) => void
    logEvent: (msg: string) => void
  }
}
