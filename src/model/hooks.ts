import type {
  BuiltInSceneId,
  ClueDropHook,
  EmojiRebusHook,
  HookDraft,
  HookFormat,
  HookRecord,
  HookSubject,
  MysteryZoomHook,
  MysteryZoomImageSource,
  MysteryZoomMode,
  OddWyrHook,
} from './types'

export interface HookFormatMeta {
  id: HookFormat
  label: string
  shortLabel: string
  tagline: string
  accentBg: string
  accentText: string
  accentTint: string
}

export const HOOK_FORMATS: HookFormatMeta[] = [
  {
    id: 'mystery-zoom',
    label: 'Mystery Zoom',
    shortLabel: 'Mystery Zoom',
    tagline: 'Zoomed / pixelated image slowly clears up',
    accentBg: '#2563EB',
    accentText: '#FFFFFF',
    accentTint: '#EFF6FF',
  },
  {
    id: 'emoji-rebus',
    label: 'Emoji Rebus',
    shortLabel: 'Emoji Rebus',
    tagline: 'Emoji puzzle tiles that hint at today’s lesson',
    accentBg: '#7C3AED',
    accentText: '#FFFFFF',
    accentTint: '#F5F3FF',
  },
  {
    id: 'clue-drop',
    label: 'Clue Drop',
    shortLabel: 'Clue Drop',
    tagline: 'Up to 5 clues from vague to obvious',
    accentBg: '#0D9488',
    accentText: '#FFFFFF',
    accentTint: '#F0FDFA',
  },
  {
    id: 'odd-wyr',
    label: 'Odd One Out / WYR',
    shortLabel: 'Odd / WYR',
    tagline: 'Spark a 60-second debate before the Reveal',
    accentBg: '#E11D48',
    accentText: '#FFFFFF',
    accentTint: '#FFF1F2',
  },
]

export const FORMAT_META_BY_ID: Record<HookFormat, HookFormatMeta> = {
  'mystery-zoom': HOOK_FORMATS[0],
  'emoji-rebus': HOOK_FORMATS[1],
  'clue-drop': HOOK_FORMATS[2],
  'odd-wyr': HOOK_FORMATS[3],
}

export const BUILT_IN_SCENES: {
  id: BuiltInSceneId
  label: string
  hint: string
}[] = [
  { id: 'volcano', label: 'Erupting Volcano', hint: 'Cross-section magma & lava' },
  { id: 'water-cycle', label: 'Water Cycle', hint: 'Ocean, clouds, rain & peaks' },
  { id: 'solar-system', label: 'Solar System', hint: 'Orbits, Saturn rings & Earth' },
  { id: 'fraction-pizza', label: 'Fraction Wheel', hint: 'Sliced geometric pie chart' },
]

export function isBuiltInSceneId(value: unknown): value is BuiltInSceneId {
  return (
    value === 'water-cycle' ||
    value === 'volcano' ||
    value === 'solar-system' ||
    value === 'fraction-pizza'
  )
}

export function getBuiltInSceneLabel(sceneId: BuiltInSceneId): string {
  return BUILT_IN_SCENES.find((s) => s.id === sceneId)?.label ?? 'Built-in scene'
}

export function getReferencedImageIds(hooks: HookRecord[]): Set<string> {
  const ids = new Set<string>()
  for (const hook of hooks) {
    if (hook.format === 'mystery-zoom' && hook.image.kind === 'upload') {
      ids.add(hook.image.imageId)
    }
  }
  return ids
}

export function getHookUploadImageId(
  hook: HookRecord | HookDraft | null | undefined,
): string | null {
  if (!hook || hook.format !== 'mystery-zoom') return null
  return hook.image.kind === 'upload' ? hook.image.imageId : null
}

export const IMAGE_STORAGE_FULL_MESSAGE =
  'Storage full — export a Backup and delete unused Hooks'

export const DEFAULT_SUBJECTS = [
  'Filipino',
  'English',
  'Mathematics',
  'Science',
  'Araling Panlipunan',
  'MAPEH',
  'Values Education',
  'TLE',
] as const

export const MAX_SUBJECT_LENGTH = 40

export function normalizeHookSubject(raw: unknown): HookSubject {
  if (typeof raw !== 'string') return 'Science'
  const trimmed = raw.trim()
  if (!trimmed) return 'Science'
  const lower = trimmed.toLowerCase()
  if (lower === 'math') return 'Mathematics'
  const builtIn = DEFAULT_SUBJECTS.find((s) => s.toLowerCase() === lower)
  if (builtIn) return builtIn
  return trimmed.slice(0, MAX_SUBJECT_LENGTH).trim()
}

export function sanitizeCustomSubjects(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>(DEFAULT_SUBJECTS.map((s) => s.toLowerCase()))
  const result: string[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim().slice(0, MAX_SUBJECT_LENGTH).trim()
    if (!trimmed) continue
    const lower = trimmed.toLowerCase()
    if (seen.has(lower)) continue
    seen.add(lower)
    result.push(trimmed)
  }
  return result
}

export function addCustomSubject(
  rawName: string,
  existingCustomSubjects: readonly string[],
): { ok: true; subject: string; nextCustomSubjects: string[] } | { ok: false; error: string } {
  const trimmed = rawName.trim().slice(0, MAX_SUBJECT_LENGTH).trim()
  if (!trimmed) return { ok: false, error: 'Enter a Subject name.' }
  const exists = [...DEFAULT_SUBJECTS, ...existingCustomSubjects].some(
    (s) => s.toLowerCase() === trimmed.toLowerCase(),
  )
  if (exists) return { ok: false, error: `"${trimmed}" already exists.` }
  return {
    ok: true,
    subject: trimmed,
    nextCustomSubjects: [...existingCustomSubjects, trimmed],
  }
}

export const EMOJI_BANK: string[] = [
  '📚', '✏️', '💡', '🧠', '⏰', '🏠', '🏫', '🔍', '❓', '⭐', '❤️', '🤝',
  '☀️', '💧', '🌱', '🌳', '🌍', '🌋', '⚡', '🔋', '🌊', '🦋', '🐶', '🍎',
  '➕', '➗', '📐', '🍕', '💰', '💻', '🔧', '🍳', '🧵', '🚗', '🚀', '📦',
  '📖', '🗣️', '✍️', '🏝️', '🗺️', '🧭', '🎵', '🎨', '⚽', '🏃', '🎭', '😊',
]

export function getHookStepCount(hook: HookRecord): number {
  switch (hook.format) {
    case 'mystery-zoom':
      return Math.min(5, Math.max(3, Math.round(hook.steps)))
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

export function createStarterDraft(format: HookFormat): HookDraft {
  switch (format) {
    case 'mystery-zoom':
      return {
        format: 'mystery-zoom',
        subject: 'Science',
        teaserLabel: 'Space Zoom Mystery',
        lessonTitle: 'The Solar System',
        revealSubtext:
          'Comparing inner rocky planets and outer gas giants orbiting our Sun.',
        image: { kind: 'scene', sceneId: 'solar-system' },
        zoomMode: 'both',
        focalX: 76,
        focalY: 58,
        steps: 4,
      }
    case 'clue-drop':
      return {
        format: 'clue-drop',
        subject: 'Science',
        teaserLabel: 'Quick Science Clues',
        lessonTitle: 'Gravity & Orbits',
        revealSubtext:
          'How mass and distance keep planets, moons, and satellites in motion.',
        clues: [
          'You cannot see it, smell it, or hold it — yet it touches everything.',
          'It pulls an apple down and keeps the Moon from flying away.',
          'The bigger an object’s mass, the stronger its invisible tug.',
          'Astronauts look like they are floating, even though it is still pulling them!',
        ],
      }
    case 'emoji-rebus':
      return {
        format: 'emoji-rebus',
        subject: 'Science',
        teaserLabel: 'Physics Emoji Teaser',
        lessonTitle: 'Electricity & Circuits',
        revealSubtext:
          'Building closed loops that carry energy from a battery to a bulb.',
        emojis: ['🔋', '⚡', '💡', '🏠'],
        revealMode: 'one-by-one',
        hint: 'Break the loop anywhere and the light goes out!',
      }
    case 'odd-wyr':
      return {
        format: 'odd-wyr',
        subject: 'Mathematics',
        teaserLabel: 'Shape Debate Opener',
        lessonTitle: 'Polygons & Curved Shapes',
        revealSubtext: 'Sorting shapes by straight sides, angles, and symmetry.',
        subMode: 'odd-one-out',
        prompt: 'Which shape does NOT belong?',
        options: ['Triangle', 'Square', 'Circle', 'Hexagon'],
        oddIndex: 2,
        whyNote: 'A circle has zero straight sides — the other three are polygons!',
      }
  }
}

export function validateHookDraftStep2(draft: HookDraft): string | null {
  switch (draft.format) {
    case 'mystery-zoom': {
      if (draft.steps < 3 || draft.steps > 5) {
        return 'Choose between 3 and 5 zoom steps.'
      }
      return null
    }
    case 'clue-drop': {
      const filled = draft.clues.filter((c) => c.trim().length > 0)
      if (filled.length < 2) {
        return 'Add at least 2 clues (vague to obvious) before continuing.'
      }
      return null
    }
    case 'emoji-rebus': {
      if (draft.emojis.length < 2 || draft.emojis.length > 6) {
        return 'Pick 2 to 6 emojis for your Emoji Rebus.'
      }
      return null
    }
    case 'odd-wyr': {
      if (!draft.prompt.trim()) return 'Enter a question prompt for the class.'
      const needed = draft.subMode === 'odd-one-out' ? 4 : 2
      const filled = draft.options.slice(0, needed).filter((o) => o.trim().length > 0)
      if (filled.length < needed) {
        return `Fill in all ${needed} options before continuing.`
      }
      if (
        draft.subMode === 'odd-one-out' &&
        (draft.oddIndex === undefined || draft.oddIndex < 0 || draft.oddIndex >= 4)
      ) {
        return 'Select which option is the odd one out.'
      }
      return null
    }
  }
}

export function normalizeHookDraft(draft: HookDraft): HookDraft {
  const subject = normalizeHookSubject(draft.subject)
  const teaserLabel =
    draft.teaserLabel.trim() || `${FORMAT_META_BY_ID[draft.format].shortLabel} · ${subject}`
  const lessonTitle = draft.lessonTitle.trim()
  const revealSubtext = draft.revealSubtext.trim()

  switch (draft.format) {
    case 'mystery-zoom':
      return {
        ...draft,
        subject,
        teaserLabel,
        lessonTitle,
        revealSubtext,
        focalX: Math.min(95, Math.max(5, Math.round(draft.focalX))),
        focalY: Math.min(95, Math.max(5, Math.round(draft.focalY))),
        steps: Math.min(5, Math.max(3, Math.round(draft.steps))),
      }
    case 'clue-drop':
      return {
        ...draft,
        subject,
        teaserLabel,
        lessonTitle,
        revealSubtext,
        clues: draft.clues.map((c) => c.trim()).filter(Boolean).slice(0, 5),
      }
    case 'emoji-rebus':
      return {
        ...draft,
        subject,
        teaserLabel,
        lessonTitle,
        revealSubtext,
        emojis: draft.emojis.map((e) => e.trim()).filter(Boolean).slice(0, 6),
        hint: draft.hint.trim(),
      }
    case 'odd-wyr': {
      const needed = draft.subMode === 'odd-one-out' ? 4 : 2
      return {
        ...draft,
        subject,
        teaserLabel,
        lessonTitle,
        revealSubtext,
        prompt: draft.prompt.trim(),
        options: draft.options.slice(0, needed).map((o) => o.trim()),
        oddIndex:
          draft.subMode === 'odd-one-out'
            ? Math.min(3, Math.max(0, draft.oddIndex ?? 0))
            : undefined,
        whyNote: draft.whyNote.trim(),
      }
    }
  }
}

export function duplicateHookRecord(
  hook: HookRecord,
  newId: string,
  now = new Date().toISOString(),
): HookRecord {
  return {
    ...hook,
    id: newId,
    teaserLabel: `${hook.teaserLabel} (Copy)`,
    createdAt: now,
    timesPlayed: 0,
  }
}

function sanitizeBase(record: Record<string, unknown>) {
  if (typeof record.id !== 'string' || !record.id) return null
  if (typeof record.lessonTitle !== 'string' || !record.lessonTitle.trim()) return null
  const subject: HookSubject = normalizeHookSubject(record.subject)
  const teaserLabel =
    typeof record.teaserLabel === 'string' && record.teaserLabel.trim()
      ? record.teaserLabel.trim()
      : 'Lesson Hook'
  return {
    id: record.id,
    subject,
    teaserLabel,
    lessonTitle: record.lessonTitle.trim(),
    revealSubtext: typeof record.revealSubtext === 'string' ? record.revealSubtext.trim() : '',
    createdAt:
      typeof record.createdAt === 'string' ? record.createdAt : new Date().toISOString(),
    timesPlayed:
      typeof record.timesPlayed === 'number' && record.timesPlayed >= 0
        ? record.timesPlayed
        : 0,
  }
}

function sanitizeMysteryZoomImage(raw: unknown): MysteryZoomImageSource | null {
  if (!raw || typeof raw !== 'object') return null
  const rec = raw as Record<string, unknown>
  if (rec.kind === 'scene' && isBuiltInSceneId(rec.sceneId)) {
    return { kind: 'scene', sceneId: rec.sceneId }
  }
  if (
    rec.kind === 'upload' &&
    typeof rec.imageId === 'string' &&
    rec.imageId.trim().length > 0 &&
    !rec.imageId.startsWith('data:')
  ) {
    return { kind: 'upload', imageId: rec.imageId.trim() }
  }
  return null
}

export function sanitizeHook(raw: unknown): HookRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const base = sanitizeBase(record)
  if (!base) return null

  switch (record.format) {
    case 'mystery-zoom': {
      const image = sanitizeMysteryZoomImage(record.image)
      if (!image) return null
      const zoomMode: MysteryZoomMode =
        record.zoomMode === 'zoom' || record.zoomMode === 'pixelate'
          ? record.zoomMode
          : 'both'
      const focalX =
        typeof record.focalX === 'number' && Number.isFinite(record.focalX)
          ? Math.min(95, Math.max(5, Math.round(record.focalX)))
          : 50
      const focalY =
        typeof record.focalY === 'number' && Number.isFinite(record.focalY)
          ? Math.min(95, Math.max(5, Math.round(record.focalY)))
          : 50
      const steps =
        typeof record.steps === 'number' && Number.isFinite(record.steps)
          ? Math.min(5, Math.max(3, Math.round(record.steps)))
          : 4
      const hook: MysteryZoomHook = {
        ...base,
        format: 'mystery-zoom',
        image,
        zoomMode,
        focalX,
        focalY,
        steps,
      }
      return hook
    }
    case 'emoji-rebus': {
      const emojis = Array.isArray(record.emojis)
        ? record.emojis.filter((e): e is string => typeof e === 'string' && e.trim().length > 0).slice(0, 6)
        : []
      if (emojis.length < 2) return null
      const revealMode =
        record.revealMode === 'all-at-once' ? 'all-at-once' : 'one-by-one'
      const hook: EmojiRebusHook = {
        ...base,
        format: 'emoji-rebus',
        emojis,
        revealMode,
        hint: typeof record.hint === 'string' ? record.hint.trim() : '',
      }
      return hook
    }
    case 'clue-drop': {
      const clues = Array.isArray(record.clues)
        ? record.clues
            .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
            .map((c) => c.trim())
            .slice(0, 5)
        : []
      if (clues.length < 2) return null
      const hook: ClueDropHook = {
        ...base,
        format: 'clue-drop',
        clues,
      }
      return hook
    }
    case 'odd-wyr': {
      const subMode =
        record.subMode === 'would-you-rather' ? 'would-you-rather' : 'odd-one-out'
      const needed = subMode === 'odd-one-out' ? 4 : 2
      const options = Array.isArray(record.options)
        ? record.options
            .filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
            .map((o) => o.trim())
            .slice(0, needed)
        : []
      if (options.length < needed) return null
      const prompt =
        typeof record.prompt === 'string' && record.prompt.trim()
          ? record.prompt.trim()
          : subMode === 'odd-one-out'
            ? 'Which one does NOT belong?'
            : 'Would you rather...'
      const oddIndex =
        subMode === 'odd-one-out'
          ? typeof record.oddIndex === 'number' &&
            record.oddIndex >= 0 &&
            record.oddIndex < 4
            ? record.oddIndex
            : 0
          : undefined
      const hook: OddWyrHook = {
        ...base,
        format: 'odd-wyr',
        subMode,
        prompt,
        options,
        oddIndex,
        whyNote: typeof record.whyNote === 'string' ? record.whyNote.trim() : '',
      }
      return hook
    }
    default:
      return null
  }
}

export function sanitizeHooks(raw: unknown): HookRecord[] {
  if (!Array.isArray(raw)) return []
  return raw.map(sanitizeHook).filter((h): h is HookRecord => h !== null)
}
