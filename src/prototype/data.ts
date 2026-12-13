// Shared in-memory demo data and actions for the Design System & App Shell prototype.
// No persistence: state resets on reload.

export type ToolId =
  | 'roster'
  | 'picker'
  | 'groups'
  | 'timer'
  | 'leaderboard'
  | 'hooks'

export type AvatarKey = 'beanie' | 'glasses' | 'curly' | 'cap' | 'braids' | 'stars'

export interface Student {
  id: string
  name: string
  avatar: AvatarKey
  points: number
  present: boolean
  note: string
}

export interface Classroom {
  id: string
  name: string
  period: string
  students: Student[]
}

export interface ToolDef {
  id: ToolId
  label: string
  shortLabel: string
  shortcut: string
  tagline: string
}

export const TOOLS: ToolDef[] = [
  {
    id: 'roster',
    label: 'Roster & Attendance',
    shortLabel: 'Roster',
    shortcut: '1',
    tagline: 'Check who is here and award quick Points',
  },
  {
    id: 'picker',
    label: 'Name Picker',
    shortLabel: 'Picker',
    shortcut: '2',
    tagline: 'Fair random Student spotlight with one-tap Points',
  },
  {
    id: 'groups',
    label: 'Group Maker',
    shortLabel: 'Groups',
    shortcut: '3',
    tagline: 'Deal present Students into balanced teams',
  },
  {
    id: 'timer',
    label: 'Timer',
    shortLabel: 'Timer',
    shortcut: '4',
    tagline: 'Back-row countdown with tactile chime',
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    shortLabel: 'Leaders',
    shortcut: '5',
    tagline: 'Celebrate Points — hideable from the projector',
  },
  {
    id: 'hooks',
    label: 'Lesson Hooks',
    shortLabel: 'Hooks',
    shortcut: '6',
    tagline: 'Play a teaser and reveal today’s lesson',
  },
]

export const INITIAL_CLASSES: Classroom[] = [
  {
    id: 'room-204',
    name: 'Room 204 · 5th Grade',
    period: 'Morning',
    students: [
      { id: 's1', name: 'Maya Lin', avatar: 'beanie', points: 14, present: true, note: 'Front row' },
      { id: 's2', name: 'Mateo Cruz', avatar: 'glasses', points: 11, present: true, note: 'Team captain' },
      { id: 's3', name: 'Zara Okafor', avatar: 'curly', points: 16, present: true, note: 'Helping desk' },
      { id: 's4', name: 'Noah Patel', avatar: 'cap', points: 9, present: true, note: 'Lab table 2' },
      { id: 's5', name: 'Chloe Park', avatar: 'braids', points: 12, present: false, note: 'Music pull-out' },
      { id: 's6', name: 'Liam Brooks', avatar: 'stars', points: 8, present: true, note: 'Back table' },
    ],
  },
  {
    id: 'period-3',
    name: 'Period 3 · Science',
    period: '10:30 AM',
    students: [
      { id: 'p1', name: 'Amara Diallo', avatar: 'braids', points: 19, present: true, note: 'Bench A' },
      { id: 'p2', name: 'Lucas Weber', avatar: 'cap', points: 13, present: true, note: 'Bench B' },
      { id: 'p3', name: 'Priya Nair', avatar: 'glasses', points: 17, present: true, note: 'Bench A' },
      { id: 'p4', name: 'Owen Kim', avatar: 'beanie', points: 10, present: true, note: 'Bench C' },
    ],
  },
  {
    id: 'homeroom-4b',
    name: 'Homeroom · 4B',
    period: '1:15 PM',
    students: [
      { id: 'h1', name: 'Sofia Rossi', avatar: 'stars', points: 7, present: true, note: 'Reading rug' },
      { id: 'h2', name: 'Eliot Vance', avatar: 'curly', points: 6, present: true, note: 'Window row' },
      { id: 'h3', name: 'Hana Sato', avatar: 'beanie', points: 9, present: true, note: 'Art table' },
      { id: 'h4', name: 'Devon Grant', avatar: 'glasses', points: 5, present: false, note: 'Nurse visit' },
    ],
  },
]

export interface PrototypeActions {
  selectTool: (tool: ToolId) => void
  selectClass: (classId: string) => void
  toggleMute: () => void
  toggleHideLeaderboard: () => void
  toggleReducedMotion: () => void
  toggleProjectorScale: () => void
  setSearchQuery: (q: string) => void
  awardPoints: (studentId: string, delta: number, reason: string) => void
  togglePresent: (studentId: string) => void
  addStudent: (name: string) => void
  pickRandomStudent: () => void
}

export interface PrototypeContext {
  activeTool: ToolId
  classes: Classroom[]
  activeClass: Classroom
  pickedStudent: Student
  muted: boolean
  hideLeaderboard: boolean
  reducedMotion: boolean
  projectorPreview: boolean
  searchQuery: string
  inputError: string | null
  lastEvent: string
  actions: PrototypeActions
}

// Tiny Web Audio tactile sound feedback — zero assets, respects global mute
let audioCtx: AudioContext | null = null

export function playTone(kind: 'tap' | 'point' | 'big' | 'skip', muted: boolean) {
  if (muted || typeof window === 'undefined') return
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume()
    }
    const now = audioCtx.currentTime
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.connect(gain)
    gain.connect(audioCtx.destination)

    if (kind === 'tap') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(520, now)
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045)
      gain.gain.setValueAtTime(0.08, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
      osc.start(now)
      osc.stop(now + 0.055)
    } else if (kind === 'point') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(587, now)
      osc.frequency.setValueAtTime(880, now + 0.055)
      gain.gain.setValueAtTime(0.1, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
      osc.start(now)
      osc.stop(now + 0.17)
    } else if (kind === 'big') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(523.25, now)
      osc.frequency.setValueAtTime(659.25, now + 0.06)
      osc.frequency.setValueAtTime(1046.5, now + 0.12)
      gain.gain.setValueAtTime(0.12, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
      osc.start(now)
      osc.stop(now + 0.29)
    } else {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(310, now)
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08)
      gain.gain.setValueAtTime(0.06, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      osc.start(now)
      osc.stop(now + 0.1)
    }
  } catch {
    // Ignore audio context autoplay errors in prototype
  }
}
