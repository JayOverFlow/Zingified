import 'fake-indexeddb/auto'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as imageStore from './model/imageStore'
import { CURRENT_SCHEMA_VERSION, STORAGE_KEY, type ZingifiedDocument } from './model/types'

const VALID_WEBP_BASE64 = 'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA='
const VALID_WEBP_DATA_URL = `data:image/webp;base64,${VALID_WEBP_BASE64}`

function makeValidWebpBlob(): Blob {
  const binary = atob(VALID_WEBP_BASE64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: 'image/webp' })
}

function readBlobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer().then((buf) => new Uint8Array(buf))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result))
      } else {
        reject(new Error('Failed to read blob bytes'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'))
    reader.readAsArrayBuffer(blob)
  })
}

function readBlobText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') return blob.text()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'))
    reader.readAsText(blob)
  })
}

function captureDownloads() {
  const files: { filename: string; textPromise: Promise<string> }[] = []
  const origCreateObjectURL = URL.createObjectURL
  const origRevokeObjectURL = URL.revokeObjectURL

  const blobByUrl = new Map<string, Blob>()
  let counter = 0

  URL.createObjectURL = vi.fn((obj: Blob | MediaSource) => {
    const url = `blob:mock-${++counter}`
    if (obj instanceof Blob) {
      blobByUrl.set(url, obj)
    }
    return url
  })
  URL.revokeObjectURL = vi.fn()

  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(function (this: HTMLAnchorElement) {
      const blob = blobByUrl.get(this.href)
      if (blob) {
        files.push({
          filename: this.download,
          textPromise: readBlobText(blob),
        })
      }
    })

  return {
    files,
    restore: () => {
      clickSpy.mockRestore()
      URL.createObjectURL = origCreateObjectURL
      URL.revokeObjectURL = origRevokeObjectURL
    },
  }
}

function seedFullDocument(overrides?: Partial<ZingifiedDocument>): ZingifiedDocument {
  const doc: ZingifiedDocument = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    classes: [
      {
        id: 'cls-1',
        name: 'Period 1 Science',
        students: [
          { id: 'stu-1', name: 'Maya Lin', avatar: 'glasses' },
          { id: 'stu-2', name: 'Leo Park', avatar: 'cap' },
        ],
        attendanceByDate: { '2026-12-01': { 'stu-2': 'late' } },
        pointAwards: [{ studentId: 'stu-1', amount: 2, at: '2026-12-01T09:00:00.000Z' }],
        toolSlots: {
          roster: { viewMode: 'rows', absenteesOnly: true, sort: 'points' },
          picker: {
            defaultMode: 'wheel',
            fairNoRepeat: true,
            skipAbsent: true,
            skipCountsAsPicked: false,
            pickedIds: ['stu-1'],
            excludedIds: ['stu-2'],
            roundNumber: 3,
          },
          groups: {
            mode: 'bySize',
            teamCount: 2,
            teamSize: 3,
            nameTheme: 'space',
            skipAbsent: true,
            pickCaptains: true,
            excludedIds: ['stu-2'],
            lockedByTeam: { 'stu-1': 'team-1' },
            keepApartPairs: [['stu-1', 'stu-2']],
            teams: [
              {
                id: 'team-1',
                name: 'Orbit Crew',
                colorIndex: 1,
                memberIds: ['stu-1'],
                captainId: 'stu-1',
                score: 4,
              },
            ],
            savedPresets: [
              {
                id: 'preset-1',
                label: 'Lab Partners',
                savedAt: '2026-12-01T08:00:00.000Z',
                mode: 'byTeams',
                teamCount: 2,
                teamSize: 2,
                teams: [
                  {
                    id: 'team-p1',
                    name: 'Nova Pilots',
                    colorIndex: 0,
                    memberIds: ['stu-1', 'stu-2'],
                    captainId: 'stu-2',
                    score: 0,
                  },
                ],
              },
            ],
          },
          timer: {
            durationSec: 240,
            activityLabel: 'Lab Opener',
            alarmSound: 'arcade',
            finalTicks: false,
          },
          leaderboard: {
            termLabel: 'Winter Term',
            lastResetAt: '2026-11-15T08:00:00.000Z',
          },
        },
      },
    ],
    hooks: [
      {
        id: 'hook-1',
        format: 'mystery-zoom',
        subject: 'Science',
        teaserLabel: 'Leaf Zoom',
        lessonTitle: 'Photosynthesis',
        revealSubtext: 'How plants capture sunlight.',
        createdAt: '2026-12-01T08:00:00.000Z',
        timesPlayed: 2,
        image: { kind: 'upload', imageId: 'img-leaf-1' },
        zoomMode: 'both',
        focalX: 40,
        focalY: 60,
        steps: 4,
      },
    ],
    settings: {
      muted: true,
      lastSelectedClassId: 'cls-1',
      lastBackupAt: null,
    },
    ...overrides,
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
  return doc
}

describe('<App /> — Backup & Class File Export/Import, Schema Migrations & Storage Health', () => {
  beforeEach(async () => {
    await imageStore.clearAllImageBlobs()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('calls navigator.storage.persist(), shows 7-day backup nudge, exports Backup with IndexedDB images, and wires Term Reset Export Backup', async () => {
    const persistMock = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('navigator', {
      ...navigator,
      storage: { persist: persistMock },
    })

    const eightDaysAgo = new Date(Date.now() - 8 * 86_400_000).toISOString()
    seedFullDocument({
      settings: {
        muted: false,
        lastSelectedClassId: 'cls-1',
        lastBackupAt: eightDaysAgo,
      },
    })
    await imageStore.putImageBlob('img-leaf-1', new Blob(['fake-webp-bytes'], { type: 'image/webp' }))

    const downloads = captureDownloads()
    try {
      const user = userEvent.setup()
      render(<App />)

      // 1. Calls navigator.storage.persist() on startup
      await waitFor(() => {
        expect(persistMock).toHaveBeenCalledTimes(1)
      })

      // 2. Shows 7-day backup nudge
      const nudge = screen.getByRole('status')
      expect(nudge).toHaveTextContent(/last backed up 8 days ago/i)

      // 3. Open Backup dialog and export Backup (.zingified.json)
      await user.click(screen.getByRole('button', { name: /^backup$/i }))
      const backupDialog = screen.getByRole('dialog', { name: /backup/i })
      await user.click(
        within(backupDialog).getByRole('button', { name: /export backup/i }),
      )

      await waitFor(() => {
        expect(downloads.files).toHaveLength(1)
      })
      expect(downloads.files[0].filename).toMatch(/\.zingified\.json$/)
      const exported = JSON.parse(await downloads.files[0].textPromise)
      expect(exported.app).toBe('zingified')
      expect(exported.scope).toBe('backup')
      expect(exported.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(typeof exported.exportedAt).toBe('string')
      expect(exported.payload.classes).toHaveLength(1)
      expect(exported.payload.hooks).toHaveLength(1)
      expect(exported.payload.images['img-leaf-1']).toMatch(/^data:image\/webp;base64,/)

      // Nudge disappears and lastBackupAt is updated in localStorage
      await waitFor(() => {
        expect(screen.queryByText(/last backed up 8 days ago/i)).not.toBeInTheDocument()
      })
      const persistedAfterExport = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(persistedAfterExport.settings.lastBackupAt).not.toBe(eightDaysAgo)
      expect(persistedAfterExport.settings.lastBackupAt).toEqual(expect.any(String))

      await user.click(within(backupDialog).getByRole('button', { name: /close dialog/i }))

      // 4. Leaderboard Term Reset dialog Export Backup CTA is wired and works
      await user.click(screen.getByRole('button', { name: /leaderboard/i }))
      await user.click(screen.getByRole('button', { name: /reset/i }))
      const resetDialog = screen.getByRole('dialog', { name: /reset period 1 science leaderboard/i })
      const resetExportBtn = within(resetDialog).getByRole('button', { name: /export backup/i })
      expect(resetExportBtn).toBeEnabled()
      await user.click(resetExportBtn)

      await waitFor(() => {
        expect(downloads.files).toHaveLength(2)
        expect(within(resetDialog).getByText(/backup saved \(\.zingified\.json\)/i)).toBeInTheDocument()
      })
    } finally {
      downloads.restore()
    }
  })

  it('round-trips a Backup across all 6 Tool slots and IndexedDB images after Cancel-autofocused confirmation, sweeping replaced orphans', async () => {
    seedFullDocument()
    const originalBlob = makeValidWebpBlob()
    await imageStore.putImageBlob('img-leaf-1', originalBlob)

    const downloads = captureDownloads()
    try {
      const user = userEvent.setup()
      const firstRender = render(<App />)

      // Export full Backup
      await user.click(screen.getByRole('button', { name: /^backup$/i }))
      const backupDialog = screen.getByRole('dialog', { name: /backup/i })
      await user.click(within(backupDialog).getByRole('button', { name: /export backup/i }))
      await waitFor(() => expect(downloads.files).toHaveLength(1))
      const backupJson = await downloads.files[0].textPromise
      firstRender.unmount()

      // Replace localStorage + IndexedDB with completely different data
      localStorage.clear()
      await imageStore.clearAllImageBlobs()
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          schemaVersion: CURRENT_SCHEMA_VERSION,
          classes: [
            {
              id: 'cls-other',
              name: 'Old Class To Replace',
              students: [{ id: 'stu-other', name: 'Old Student', avatar: 'beanie' }],
              attendanceByDate: {},
              pointAwards: [],
              toolSlots: {},
            },
          ],
          hooks: [
            {
              id: 'hook-old',
              format: 'mystery-zoom',
              subject: 'General',
              teaserLabel: 'Old Upload',
              lessonTitle: 'Old Lesson',
              revealSubtext: '',
              createdAt: '2026-12-01T00:00:00.000Z',
              timesPlayed: 0,
              image: { kind: 'upload', imageId: 'img-old-orphan' },
              zoomMode: 'both',
              focalX: 50,
              focalY: 50,
              steps: 3,
            },
          ],
          settings: { muted: false, lastSelectedClassId: 'cls-other', lastBackupAt: null },
        }),
      )
      await imageStore.putImageBlob('img-old-orphan', new Blob(['old-bytes'], { type: 'image/webp' }))

      const secondRender = render(<App />)
      expect(screen.getByText('Old Student')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /^backup$/i }))
      const dialog2 = screen.getByRole('dialog', { name: /backup/i })
      const fileInput = within(dialog2).getByLabelText(/import backup/i)
      const backupFile = new File([backupJson], 'school-backup.zingified.json', {
        type: 'application/json',
      })

      // Upload opens destructive confirmation with Cancel autofocused
      await user.upload(fileInput, backupFile)
      const confirmDialog = await screen.findByRole('dialog', {
        name: /replace everything/i,
      })
      expect(within(confirmDialog).getByRole('button', { name: /^cancel$/i })).toHaveFocus()

      // Cancelling leaves existing data untouched
      await user.click(within(confirmDialog).getByRole('button', { name: /^cancel$/i }))
      expect(screen.getByText('Old Student')).toBeInTheDocument()

      // Upload again and confirm replacement
      await user.upload(fileInput, backupFile)
      const confirmDialog2 = await screen.findByRole('dialog', {
        name: /replace everything/i,
      })
      await user.click(within(confirmDialog2).getByRole('button', { name: /replace everything/i }))

      await waitFor(() => {
        expect(screen.getByText('Maya Lin')).toBeInTheDocument()
      })
      expect(screen.queryByText('Old Student')).not.toBeInTheDocument()

      // IndexedDB has restored image and swept old orphan
      await waitFor(async () => {
        expect(await imageStore.getImageBlob('img-old-orphan')).toBeNull()
        const restoredBlob = await imageStore.getImageBlob('img-leaf-1')
        expect(restoredBlob).not.toBeNull()
        expect(await readBlobBytes(restoredBlob!)).toEqual(await readBlobBytes(originalBlob))
      })

      // Verify all 6 Tool slots survived across reload
      secondRender.unmount()
      render(<App />)
      const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(persisted.classes[0].toolSlots.roster).toMatchObject({ viewMode: 'rows', absenteesOnly: true, sort: 'points' })
      expect(persisted.classes[0].toolSlots.picker).toMatchObject({ defaultMode: 'wheel', roundNumber: 3, pickedIds: ['stu-1'] })
      expect(persisted.classes[0].toolSlots.groups).toMatchObject({ mode: 'bySize', nameTheme: 'space' })
      expect(persisted.classes[0].toolSlots.timer).toMatchObject({ durationSec: 240, activityLabel: 'Lab Opener', alarmSound: 'arcade', finalTicks: false })
      expect(persisted.classes[0].toolSlots.leaderboard).toMatchObject({ termLabel: 'Winter Term' })
      expect(persisted.hooks[0]).toMatchObject({ lessonTitle: 'Photosynthesis', image: { kind: 'upload', imageId: 'img-leaf-1' } })

      // Check UI renders restored Timer, Leaderboard, Group Maker, Picker, and Hooks
      await user.click(screen.getByRole('button', { name: /timer/i }))
      expect(screen.getByText('Lab Opener')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /leaderboard/i }))
      expect(screen.getByRole('heading', { name: /winter term — point race/i })).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /group maker/i }))
      const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
      await user.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))
      expect(
        within(screen.getByRole('region', { name: /teams grid/i })).getByText('Orbit Crew'),
      ).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /lesson hooks/i }))
      expect(screen.getByRole('heading', { name: 'Photosynthesis' })).toBeInTheDocument()
    } finally {
      downloads.restore()
    }
  })

  it('aborts corrupt JSON, invalid image data URLs, and Phase-2 IndexedDB failures cleanly without mutating existing data', async () => {
    seedFullDocument({
      classes: [
        {
          id: 'cls-safe',
          name: 'Existing Safe Class',
          students: [{ id: 'stu-safe', name: 'Safe Student', avatar: 'stars' }],
          attendanceByDate: {},
          pointAwards: [],
          toolSlots: {},
        },
      ],
      hooks: [
        {
          id: 'hook-safe',
          format: 'mystery-zoom',
          subject: 'Science',
          teaserLabel: 'Safe Zoom',
          lessonTitle: 'Safe Lesson',
          revealSubtext: '',
          createdAt: '2026-12-01T00:00:00.000Z',
          timesPlayed: 0,
          image: { kind: 'upload', imageId: 'existing-img-1' },
          zoomMode: 'both',
          focalX: 50,
          focalY: 50,
          steps: 3,
        },
      ],
    })
    await imageStore.putImageBlob('existing-img-1', new Blob(['safe-bytes'], { type: 'image/webp' }))

    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /^backup$/i }))
    const backupDialog = screen.getByRole('dialog', { name: /backup/i })
    const fileInput = within(backupDialog).getByLabelText(/import backup/i)

    // 1. Corrupt JSON aborts cleanly
    await user.upload(
      fileInput,
      new File(['{corrupt json'], 'bad.zingified.json', { type: 'application/json' }),
    )
    expect(await within(backupDialog).findByRole('alert')).toHaveTextContent(/invalid|json/i)
    expect(screen.getByText('Safe Student')).toBeInTheDocument()

    // 2. Corrupt embedded image base64 aborts in Phase 1 before confirmation/write
    const badImgBackup = JSON.stringify({
      app: 'zingified',
      scope: 'backup',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-12-10T00:00:00.000Z',
      payload: {
        classes: [{ id: 'cls-new', name: 'New Class', students: [], attendanceByDate: {}, pointAwards: [], toolSlots: {} }],
        hooks: [
          {
            id: 'h-new',
            format: 'mystery-zoom',
            subject: 'Science',
            teaserLabel: 'Bad Img',
            lessonTitle: 'Bad',
            revealSubtext: '',
            createdAt: '2026-12-10T00:00:00.000Z',
            timesPlayed: 0,
            image: { kind: 'upload', imageId: 'img-bad' },
            zoomMode: 'both',
            focalX: 50,
            focalY: 50,
            steps: 3,
          },
        ],
        settings: { muted: false, lastSelectedClassId: 'cls-new', lastBackupAt: null },
        images: { 'img-bad': 'data:image/webp;base64,!!!not-base64!!!' },
      },
    })
    await user.upload(
      fileInput,
      new File([badImgBackup], 'bad-img.zingified.json', { type: 'application/json' }),
    )
    expect(await within(backupDialog).findByRole('alert')).toHaveTextContent(/image/i)
    expect(screen.queryByRole('dialog', { name: /replace everything/i })).not.toBeInTheDocument()
    expect(screen.getByText('Safe Student')).toBeInTheDocument()

    // 2b. Valid base64 that is NOT a decodable image (e.g. "AAAA") aborts in Phase 1
    const corruptBytesBackup = badImgBackup.replace(
      'data:image/webp;base64,!!!not-base64!!!',
      'data:image/webp;base64,AAAA',
    )
    await user.upload(
      fileInput,
      new File([corruptBytesBackup], 'corrupt-img.zingified.json', { type: 'application/json' }),
    )
    expect(await within(backupDialog).findByRole('alert')).toHaveTextContent(/decode|image/i)
    expect(screen.queryByRole('dialog', { name: /replace everything/i })).not.toBeInTheDocument()
    expect(screen.getByText('Safe Student')).toBeInTheDocument()

    // 3. Phase-2 IndexedDB write failure rolls back / sweeps partial blobs & leaves localStorage untouched
    const validTwoImgBackup = JSON.stringify({
      app: 'zingified',
      scope: 'backup',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-12-10T00:00:00.000Z',
      payload: {
        classes: [{ id: 'cls-new', name: 'New Class', students: [], attendanceByDate: {}, pointAwards: [], toolSlots: {} }],
        hooks: [
          {
            id: 'h-1',
            format: 'mystery-zoom',
            subject: 'Science',
            teaserLabel: 'One',
            lessonTitle: 'One',
            revealSubtext: '',
            createdAt: '2026-12-10T00:00:00.000Z',
            timesPlayed: 0,
            image: { kind: 'upload', imageId: 'new-img-1' },
            zoomMode: 'both',
            focalX: 50,
            focalY: 50,
            steps: 3,
          },
          {
            id: 'h-2',
            format: 'mystery-zoom',
            subject: 'Science',
            teaserLabel: 'Two',
            lessonTitle: 'Two',
            revealSubtext: '',
            createdAt: '2026-12-10T00:00:00.000Z',
            timesPlayed: 0,
            image: { kind: 'upload', imageId: 'new-img-2' },
            zoomMode: 'both',
            focalX: 50,
            focalY: 50,
            steps: 3,
          },
        ],
        settings: { muted: false, lastSelectedClassId: 'cls-new', lastBackupAt: null },
        images: {
          'new-img-1': VALID_WEBP_DATA_URL,
          'new-img-2': VALID_WEBP_DATA_URL,
        },
      },
    })

    const putSpy = vi.spyOn(imageStore, 'putImageBlob')
    putSpy.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new imageStore.ImageStorageFullError())

    await user.upload(
      fileInput,
      new File([validTwoImgBackup], 'two-imgs.zingified.json', { type: 'application/json' }),
    )
    const confirmDialog = await screen.findByRole('dialog', {
      name: /replace everything/i,
    })
    await user.click(within(confirmDialog).getByRole('button', { name: /replace everything/i }))

    await waitFor(() => {
      expect(within(backupDialog).getByRole('alert')).toHaveTextContent(/storage|failed|abort/i)
    })
    // Existing Class, localStorage, and existing-img-1 are untouched; partial new-img-1 swept
    expect(screen.getByText('Safe Student')).toBeInTheDocument()
    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    expect(persisted.classes[0].name).toBe('Existing Safe Class')
    await waitFor(async () => {
      expect(await imageStore.getImageBlob('existing-img-1')).not.toBeNull()
      expect(await imageStore.getImageBlob('new-img-1')).toBeNull()
    })
  })

  it('exports Class file without Hooks/images and imports Class file with fresh IDs and (2)/(3) name collision suffixes', async () => {
    seedFullDocument()
    await imageStore.putImageBlob('img-leaf-1', new Blob(['leaf'], { type: 'image/webp' }))

    const downloads = captureDownloads()
    try {
      const user = userEvent.setup()
      render(<App />)

      await user.click(screen.getByRole('button', { name: /manage classes/i }))
      const manager = screen.getByRole('dialog', { name: /manage classes/i })

      // Export Class file
      await user.click(
        within(manager).getByRole('button', { name: /export class file for period 1 science/i }),
      )
      await waitFor(() => expect(downloads.files).toHaveLength(1))
      expect(downloads.files[0].filename).toMatch(/\.zingified\.json$/)
      const classFileRaw = await downloads.files[0].textPromise
      expect(classFileRaw).not.toContain('Photosynthesis')
      expect(classFileRaw).not.toContain('img-leaf-1')
      expect(classFileRaw).not.toContain('data:image/')
      const parsedClassFile = JSON.parse(classFileRaw)
      expect(parsedClassFile.app).toBe('zingified')
      expect(parsedClassFile.scope).toBe('class')
      expect(parsedClassFile.payload.hooks).toBeUndefined()
      expect(parsedClassFile.payload.images).toBeUndefined()

      // Import Class file -> creates 'Period 1 Science (2)' with regenerated IDs
      const classImportInput = within(manager).getByLabelText(/import class file/i)
      await user.upload(
        classImportInput,
        new File([classFileRaw], 'period-1.class.zingified.json', {
          type: 'application/json',
        }),
      )

      await waitFor(() => {
        expect(within(manager).getByText('Period 1 Science (2)')).toBeInTheDocument()
      })

      // Import same Class file again -> creates 'Period 1 Science (3)'
      await user.upload(
        classImportInput,
        new File([classFileRaw], 'period-1.class.zingified.json', {
          type: 'application/json',
        }),
      )
      await waitFor(() => {
        expect(within(manager).getByText('Period 1 Science (3)')).toBeInTheDocument()
      })

      const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
      expect(persisted.classes).toHaveLength(3)
      const original = persisted.classes[0]
      const copy2 = persisted.classes[1]
      expect(original.id).toBe('cls-1')
      expect(copy2.id).not.toBe(original.id)
      expect(copy2.name).toBe('Period 1 Science (2)')
      expect(copy2.students).toHaveLength(2)
      expect(copy2.students[0].id).not.toBe(original.students[0].id)
      expect(copy2.students[1].id).not.toBe(original.students[1].id)

      // Remapped attendance, pointAwards, picker, and groups IDs
      const newMayaId = copy2.students[0].id
      const newLeoId = copy2.students[1].id
      expect(copy2.attendanceByDate['2026-12-01']).toEqual({ [newLeoId]: 'late' })
      expect(copy2.pointAwards[0].studentId).toBe(newMayaId)
      expect(copy2.pointAwards[0].amount).toBe(2)

      expect(copy2.toolSlots.picker).toMatchObject({
        defaultMode: 'wheel',
        pickedIds: [newMayaId],
        excludedIds: [newLeoId],
        roundNumber: 3,
      })

      const groupsSlot = copy2.toolSlots.groups as {
        teams: { id: string; memberIds: string[]; captainId: string | null }[]
        lockedByTeam: Record<string, string>
        keepApartPairs: [string, string][]
        savedPresets: { id: string; teams: { id: string; memberIds: string[]; captainId: string | null }[] }[]
      }
      expect(groupsSlot.teams[0].id).not.toBe('team-1')
      expect(groupsSlot.teams[0].memberIds).toEqual([newMayaId])
      expect(groupsSlot.teams[0].captainId).toBe(newMayaId)
      expect(groupsSlot.lockedByTeam).toEqual({ [newMayaId]: groupsSlot.teams[0].id })
      expect(groupsSlot.keepApartPairs).toEqual([[newMayaId, newLeoId]])
      expect(groupsSlot.savedPresets[0].id).not.toBe('preset-1')
      expect(groupsSlot.savedPresets[0].teams[0].memberIds).toEqual([newMayaId, newLeoId])
      expect(groupsSlot.savedPresets[0].teams[0].captainId).toBe(newLeoId)
    } finally {
      downloads.restore()
    }
  })

  it('preserves locked Students across Re-Deal after Class file import remaps team IDs', async () => {
    const classEnvelope = {
      app: 'zingified',
      scope: 'class',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt: '2026-12-10T00:00:00.000Z',
      payload: {
        class: {
          id: 'cls-orig',
          name: 'Locked Group Class',
          students: [
            { id: 's1', name: 'Maya Lin', avatar: 'glasses' },
            { id: 's2', name: 'Leo Park', avatar: 'cap' },
            { id: 's3', name: 'Samira Ali', avatar: 'curly' },
            { id: 's4', name: 'Noah Brooks', avatar: 'beanie' },
          ],
          attendanceByDate: {},
          pointAwards: [],
          toolSlots: {
            groups: {
              mode: 'byTeams',
              teamCount: 2,
              teamSize: 2,
              nameTheme: 'space',
              skipAbsent: true,
              pickCaptains: false,
              excludedIds: [],
              lockedByTeam: { s1: 'team-1' },
              keepApartPairs: [],
              teams: [
                {
                  id: 'team-1',
                  name: 'Orbit Crew',
                  colorIndex: 0,
                  memberIds: ['s1', 's2'],
                  captainId: null,
                  score: 0,
                },
                {
                  id: 'team-2',
                  name: 'Comet Squad',
                  colorIndex: 1,
                  memberIds: ['s3', 's4'],
                  captainId: null,
                  score: 0,
                },
              ],
              savedPresets: [],
            },
          },
        },
      },
    }

    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /manage classes/i }))
    const manager = screen.getByRole('dialog', { name: /manage classes/i })
    await user.upload(
      within(manager).getByLabelText(/import class file/i),
      new File([JSON.stringify(classEnvelope)], 'locked.class.zingified.json', {
        type: 'application/json',
      }),
    )
    await waitFor(() => {
      expect(within(manager).getByText('Locked Group Class')).toBeInTheDocument()
    })
    await user.click(within(manager).getByRole('button', { name: /^done$/i }))

    await user.click(screen.getByRole('button', { name: /group maker/i }))
    const cardDealCard = screen.getByRole('heading', { name: 'Card Deal' }).closest('article')!
    await user.click(within(cardDealCard).getByRole('button', { name: /open stage/i }))
    const setup = screen.getByRole('region', { name: /deal setup/i })
    const reDealBtn = within(setup).getByRole('button', {
      name: /re-deal \(keep 1 locked\)/i,
    })

    for (let i = 0; i < 4; i++) {
      await user.click(reDealBtn)
      const skipBtn = within(setup).queryByRole('button', { name: /skip/i })
      if (skipBtn) await user.click(skipBtn)
      const cards = within(screen.getByRole('region', { name: /teams grid/i })).getAllByRole('article')
      expect(within(cards[0]).getByText('Maya Lin')).toBeInTheDocument()
    }

    const persisted = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as ZingifiedDocument
    const groups = persisted.classes[0].toolSlots.groups as {
      teams: { id: string; memberIds: string[] }[]
      lockedByTeam: Record<string, string>
    }
    const newMayaId = persisted.classes[0].students.find((s) => s.name === 'Maya Lin')!.id
    expect(groups.lockedByTeam[newMayaId]).toBe(groups.teams[0].id)
    expect(groups.teams[0].memberIds).toContain(newMayaId)
  })

  it('migrates older schemaVersion payloads on localStorage load and .zingified.json import, and rejects newer schemaVersion with "Update Zingified to open this file"', async () => {
    // Seed v0 localStorage document
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 0,
        classes: [
          {
            id: 'cls-v0',
            name: 'Legacy V0 Class',
            students: [{ id: 'stu-v0', name: 'V0 Student', avatarId: 'curly' }],
            attendanceByDate: {},
            pointAwards: [{ studentId: 'stu-v0', points: 3, at: '2026-11-01T09:00:00.000Z' }],
            toolSlots: {},
          },
        ],
        hooks: [],
        settings: { soundMuted: true, activeClassId: 'cls-v0' },
      }),
    )

    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByText('V0 Student')).toBeInTheDocument()
    expect(screen.getByText('3 pts')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /unmute sound effects/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Future Backup file rejected with exact message
    await user.click(screen.getByRole('button', { name: /^backup$/i }))
    const backupDialog = screen.getByRole('dialog', { name: /backup/i })
    const backupInput = within(backupDialog).getByLabelText(/import backup/i)
    await user.upload(
      backupInput,
      new File(
        [
          JSON.stringify({
            app: 'zingified',
            scope: 'backup',
            schemaVersion: 99,
            exportedAt: '2027-01-01T00:00:00.000Z',
            payload: { classes: [], hooks: [], settings: {} },
          }),
        ],
        'future.zingified.json',
        { type: 'application/json' },
      ),
    )
    expect(await within(backupDialog).findByRole('alert')).toHaveTextContent(
      'Update Zingified to open this file',
    )
    await user.click(within(backupDialog).getByRole('button', { name: /done/i }))

    // Future Class file rejected & v0 Class file migrated forward
    await user.click(screen.getByRole('button', { name: /manage classes/i }))
    const manager = screen.getByRole('dialog', { name: /manage classes/i })
    const classInput = within(manager).getByLabelText(/import class file/i)

    await user.upload(
      classInput,
      new File(
        [
          JSON.stringify({
            app: 'zingified',
            scope: 'class',
            schemaVersion: 99,
            exportedAt: '2027-01-01T00:00:00.000Z',
            payload: { class: { id: 'c', name: 'Future', students: [] } },
          }),
        ],
        'future-class.zingified.json',
        { type: 'application/json' },
      ),
    )
    expect(await within(manager).findByRole('alert')).toHaveTextContent(
      'Update Zingified to open this file',
    )

    await user.upload(
      classInput,
      new File(
        [
          JSON.stringify({
            app: 'zingified',
            scope: 'class',
            schemaVersion: 0,
            exportedAt: '2026-06-01T00:00:00.000Z',
            payload: {
              class: {
                id: 'cls-legacy-import',
                name: 'Migrated Class',
                students: [{ id: 's-old', name: 'Ada Lovelace', avatarId: 'glasses' }],
                attendanceByDate: {},
                pointAwards: [{ studentId: 's-old', points: 4, at: '2026-06-01T09:00:00.000Z' }],
                toolSlots: {},
              },
            },
          }),
        ],
        'v0-class.zingified.json',
        { type: 'application/json' },
      ),
    )

    await waitFor(() => {
      expect(within(manager).getByText('Migrated Class')).toBeInTheDocument()
    })
    await user.click(within(manager).getByRole('button', { name: /done/i }))
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('4 pts')).toBeInTheDocument()
  })

  it('shows a blocking "export a Backup now" warning on localStorage QuotaExceededError and still exports Backup', async () => {
    seedFullDocument()
    const downloads = captureDownloads()
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      })

    try {
      const user = userEvent.setup()
      render(<App />)

      await user.keyboard('m')

      const quotaDialog = await screen.findByRole('dialog', { name: /storage full/i })
      expect(within(quotaDialog).getByRole('alert')).toHaveTextContent(/export a backup now/i)

      await user.click(
        within(quotaDialog).getByRole('button', { name: /export backup/i }),
      )
      await waitFor(() => {
        expect(downloads.files).toHaveLength(1)
      })
      expect(downloads.files[0].filename).toMatch(/\.zingified\.json$/)
    } finally {
      setItemSpy.mockRestore()
      downloads.restore()
    }
  })
})
