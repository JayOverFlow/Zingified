import { getReferencedImageIds } from './hooks'
import {
  getImageBlob,
  putImageBlob,
  sweepOrphanedImageBlobs,
} from './imageStore'
import { createId, saveDocument, tryMigrateDocument } from './storage'
import {
  CURRENT_SCHEMA_VERSION,
  type AppSettings,
  type AttendanceException,
  type Classroom,
  type GroupMakerToolSlot,
  type GroupTeam,
  type HookRecord,
  type PickerToolSlot,
  type ZingifiedDocument,
} from './types'

export const ZINGIFIED_APP_ID = 'zingified'
export const BACKUP_NUDGE_DAYS = 7
export const FUTURE_SCHEMA_ERROR = 'Update Zingified to open this file'

export interface ZingifiedBackupEnvelope {
  app: typeof ZINGIFIED_APP_ID
  scope: 'backup'
  schemaVersion: number
  exportedAt: string
  payload: {
    classes: Classroom[]
    hooks: HookRecord[]
    settings: AppSettings
    images: Record<string, string>
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persist === 'function'
    ) {
      return await navigator.storage.persist()
    }
  } catch {
    // Ignore storage persistence permission errors
  }
  return false
}

export function getBackupOverdueDays(
  lastBackupAt: string | null,
  nowMs = Date.now(),
): number | null {
  if (!lastBackupAt) return null
  const parsed = Date.parse(lastBackupAt)
  if (!Number.isFinite(parsed)) return null
  const days = Math.floor((nowMs - parsed) / 86_400_000)
  return days >= BACKUP_NUDGE_DAYS ? days : null
}

async function readBlobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer())
  }
  return await new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result))
      } else {
        reject(new Error('Failed to read Blob bytes.'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read Blob bytes.'))
    reader.readAsArrayBuffer(blob)
  })
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  const bytes = await readBlobBytes(blob)
  const mime = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/webp'
  return `data:${mime};base64,${bytesToBase64(bytes)}`
}

export async function buildBackupEnvelope(
  doc: ZingifiedDocument,
  now = new Date().toISOString(),
): Promise<ZingifiedBackupEnvelope> {
  const imageIds = getReferencedImageIds(doc.hooks)
  const images: Record<string, string> = {}
  for (const imageId of imageIds) {
    const blob = await getImageBlob(imageId)
    if (blob) {
      images[imageId] = await blobToDataUrl(blob)
    }
  }

  return {
    app: ZINGIFIED_APP_ID,
    scope: 'backup',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: now,
    payload: {
      classes: doc.classes,
      hooks: doc.hooks,
      settings: {
        ...doc.settings,
        lastBackupAt: now,
      },
      images,
    },
  }
}

export function getBackupFilename(now = new Date()): string {
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `zingified-backup-${yyyy}-${mm}-${dd}.zingified.json`
}

export function downloadZingifiedFile(filename: string, data: unknown): void {
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return
  }
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => {
    if (typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(url)
    }
  }, 1000)
}

export async function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return await file.text()
  }
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file.'))
    reader.readAsText(file)
  })
}

function decodeDataUrlBytes(dataUrl: string): { mime: string; bytes: Uint8Array } {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim(),
  )
  if (!match) {
    throw new Error('Invalid image data URL.')
  }
  const mime = match[1].toLowerCase()
  const base64 = match[2]
  if (!base64) {
    throw new Error('Empty image data.')
  }
  const binary = atob(base64)
  if (binary.length === 0) {
    throw new Error('Empty image payload.')
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return { mime, bytes }
}

function readAscii(bytes: Uint8Array, start: number, end: number): string {
  let out = ''
  for (let i = start; i < end && i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i])
  }
  return out
}

function hasValidImageMagicBytes(bytes: Uint8Array, mime: string): boolean {
  switch (mime) {
    case 'image/png':
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      )
    case 'image/jpeg':
    case 'image/jpg':
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    case 'image/gif': {
      const head = readAscii(bytes, 0, 6)
      return head === 'GIF87a' || head === 'GIF89a'
    }
    case 'image/webp':
      return (
        bytes.length >= 12 &&
        readAscii(bytes, 0, 4) === 'RIFF' &&
        readAscii(bytes, 8, 12) === 'WEBP'
      )
    case 'image/svg+xml': {
      const text = new TextDecoder().decode(bytes).trim().toLowerCase()
      return (
        (text.startsWith('<svg') || text.startsWith('<?xml')) &&
        text.includes('<svg')
      )
    }
    default:
      return false
  }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const { mime, bytes } = decodeDataUrlBytes(dataUrl)
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime })
}

async function decodeAndVerifyImageDataUrl(dataUrl: string): Promise<Blob> {
  const { mime, bytes } = decodeDataUrlBytes(dataUrl)
  if (!hasValidImageMagicBytes(bytes, mime)) {
    throw new Error('Invalid image header or magic bytes.')
  }
  const blob = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime })
  if (typeof createImageBitmap === 'function' && mime !== 'image/svg+xml') {
    const bitmap = await createImageBitmap(blob)
    bitmap.close()
  }
  return blob
}

type EnvelopeParseResult =
  | {
      ok: true
      schemaVersion: number
      payload: Record<string, unknown>
    }
  | { ok: false; message: string }

function parseZingifiedEnvelope(
  rawJson: string,
  expectedScope: 'backup' | 'class',
): EnvelopeParseResult {
  const label = expectedScope === 'backup' ? 'Backup' : 'Class file'
  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    return {
      ok: false,
      message: `Invalid JSON file — could not read this ${label}.`,
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, message: `Invalid ${label} structure.` }
  }

  const envelope = parsed as Record<string, unknown>
  if (envelope.app !== ZINGIFIED_APP_ID) {
    return {
      ok: false,
      message: 'This file is not a valid Zingified .zingified.json file.',
    }
  }

  const schemaVersion = envelope.schemaVersion
  if (
    typeof schemaVersion !== 'number' ||
    !Number.isInteger(schemaVersion) ||
    schemaVersion < 0
  ) {
    return { ok: false, message: `Invalid schemaVersion in ${label}.` }
  }
  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return { ok: false, message: FUTURE_SCHEMA_ERROR }
  }

  if (expectedScope === 'backup' && envelope.scope === 'class') {
    return {
      ok: false,
      message: 'This is a Class file, not a Backup. Import it from Manage Classes.',
    }
  }
  if (expectedScope === 'class' && envelope.scope === 'backup') {
    return {
      ok: false,
      message: 'This is a full Backup file, not a Class file. Import it from Backup.',
    }
  }
  if (envelope.scope !== expectedScope) {
    return { ok: false, message: `Unsupported file scope for ${label} import.` }
  }

  const payload = envelope.payload
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, message: `Invalid ${label} payload.` }
  }

  return {
    ok: true,
    schemaVersion,
    payload: payload as Record<string, unknown>,
  }
}

export interface PreparedBackupImport {
  doc: ZingifiedDocument
  images: Map<string, Blob>
}

export type BackupPrepareResult =
  | { ok: true; prepared: PreparedBackupImport }
  | { ok: false; message: string }

export async function prepareBackupImport(
  rawJson: string,
): Promise<BackupPrepareResult> {
  const parsed = parseZingifiedEnvelope(rawJson, 'backup')
  if (!parsed.ok) return parsed

  const { schemaVersion, payload: payloadObj } = parsed
  if (!Array.isArray(payloadObj.classes)) {
    return { ok: false, message: 'Invalid Backup payload: missing Classes list.' }
  }

  const migrated = tryMigrateDocument({
    schemaVersion,
    classes: payloadObj.classes,
    hooks: payloadObj.hooks,
    settings: payloadObj.settings,
  })
  if (!migrated.ok) {
    return { ok: false, message: migrated.message }
  }

  const images = new Map<string, Blob>()
  const rawImages = payloadObj.images
  if (rawImages !== undefined) {
    if (!rawImages || typeof rawImages !== 'object' || Array.isArray(rawImages)) {
      return { ok: false, message: 'Invalid embedded images map in Backup.' }
    }
    for (const [imageId, dataUrl] of Object.entries(
      rawImages as Record<string, unknown>,
    )) {
      if (!imageId || typeof dataUrl !== 'string') {
        return {
          ok: false,
          message: `Invalid image entry "${imageId}" in Backup.`,
        }
      }
      try {
        images.set(imageId, await decodeAndVerifyImageDataUrl(dataUrl))
      } catch {
        return {
          ok: false,
          message: `Could not decode embedded image "${imageId}". Import aborted.`,
        }
      }
    }
  }

  return {
    ok: true,
    prepared: {
      doc: migrated.doc,
      images,
    },
  }
}

export async function commitBackupImport(
  prepared: PreparedBackupImport,
  currentHooks: HookRecord[],
): Promise<{ ok: true; doc: ZingifiedDocument } | { ok: false; message: string }> {
  const existingReferenced = getReferencedImageIds(currentHooks)

  try {
    for (const [imageId, blob] of prepared.images.entries()) {
      await putImageBlob(imageId, blob)
    }
  } catch {
    await sweepOrphanedImageBlobs(existingReferenced)
    return {
      ok: false,
      message:
        'Storage full — could not import Backup images. Existing data was not changed.',
    }
  }

  const saveRes = saveDocument(prepared.doc)
  if (!saveRes.ok) {
    await sweepOrphanedImageBlobs(existingReferenced)
    return {
      ok: false,
      message: `Import aborted: ${saveRes.message}`,
    }
  }

  await sweepOrphanedImageBlobs(getReferencedImageIds(prepared.doc.hooks))
  return { ok: true, doc: prepared.doc }
}

export interface ZingifiedClassEnvelope {
  app: typeof ZINGIFIED_APP_ID
  scope: 'class'
  schemaVersion: number
  exportedAt: string
  payload: {
    class: Classroom
  }
}

export function buildClassFileEnvelope(
  cls: Classroom,
  now = new Date().toISOString(),
): ZingifiedClassEnvelope {
  return {
    app: ZINGIFIED_APP_ID,
    scope: 'class',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: now,
    payload: {
      class: cls,
    },
  }
}

export function getClassFilename(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'class'}.class.zingified.json`
}

export function resolveUniqueClassName(
  desiredName: string,
  existingClasses: Classroom[],
): string {
  const existing = new Set(
    existingClasses.map((c) => c.name.trim().toLowerCase()),
  )
  const trimmed = desiredName.trim() || 'Imported Class'
  if (!existing.has(trimmed.toLowerCase())) return trimmed
  let n = 2
  while (existing.has(`${trimmed} (${n})`.toLowerCase())) {
    n++
  }
  return `${trimmed} (${n})`
}

function remapGroupTeamIds(
  teams: GroupTeam[],
  studentIdMap: Map<string, string>,
  teamIdMap?: Map<string, string>,
): GroupTeam[] {
  return teams.map((team) => {
    const newTeamId = createId('team')
    teamIdMap?.set(team.id, newTeamId)
    const memberIds = team.memberIds
      .map((id) => studentIdMap.get(id))
      .filter((id): id is string => Boolean(id))
    const mappedCaptain = team.captainId
      ? (studentIdMap.get(team.captainId) ?? null)
      : null
    return {
      ...team,
      id: newTeamId,
      memberIds,
      captainId:
        mappedCaptain && memberIds.includes(mappedCaptain) ? mappedCaptain : null,
    }
  })
}

export function remapClassIds(
  cls: Classroom,
  existingClasses: Classroom[],
): Classroom {
  const studentIdMap = new Map<string, string>()
  const students = cls.students.map((s) => {
    const newId = createId('stu')
    studentIdMap.set(s.id, newId)
    return { ...s, id: newId }
  })

  const attendanceByDate: Record<string, Record<string, AttendanceException>> = {}
  for (const [dateKey, entries] of Object.entries(cls.attendanceByDate)) {
    const nextEntries: Record<string, AttendanceException> = {}
    for (const [oldStudentId, status] of Object.entries(entries)) {
      const mapped = studentIdMap.get(oldStudentId)
      if (mapped) nextEntries[mapped] = status
    }
    if (Object.keys(nextEntries).length > 0) {
      attendanceByDate[dateKey] = nextEntries
    }
  }

  const pointAwards = cls.pointAwards
    .map((award) => {
      const mapped = studentIdMap.get(award.studentId)
      return mapped ? { ...award, studentId: mapped } : null
    })
    .filter((a): a is NonNullable<typeof a> => a !== null)

  const toolSlots: Record<string, unknown> = { ...cls.toolSlots }

  if (toolSlots.picker && typeof toolSlots.picker === 'object') {
    const picker = toolSlots.picker as Partial<PickerToolSlot>
    toolSlots.picker = {
      ...picker,
      pickedIds: Array.isArray(picker.pickedIds)
        ? picker.pickedIds
            .map((id) => studentIdMap.get(id))
            .filter((id): id is string => Boolean(id))
        : [],
      excludedIds: Array.isArray(picker.excludedIds)
        ? picker.excludedIds
            .map((id) => studentIdMap.get(id))
            .filter((id): id is string => Boolean(id))
        : [],
    }
  }

  if (toolSlots.groups && typeof toolSlots.groups === 'object') {
    const groups = toolSlots.groups as Partial<GroupMakerToolSlot>
    const teamIdMap = new Map<string, string>()
    const teams = Array.isArray(groups.teams)
      ? remapGroupTeamIds(groups.teams, studentIdMap, teamIdMap)
      : []

    const lockedByTeam: Record<string, string> = {}
    if (groups.lockedByTeam && typeof groups.lockedByTeam === 'object') {
      for (const [oldStudentId, oldTeamId] of Object.entries(groups.lockedByTeam)) {
        const newStudentId = studentIdMap.get(oldStudentId)
        const newTeamId = teamIdMap.get(oldTeamId)
        if (newStudentId && newTeamId) {
          lockedByTeam[newStudentId] = newTeamId
        }
      }
    }

    const keepApartPairs: [string, string][] = Array.isArray(groups.keepApartPairs)
      ? groups.keepApartPairs
          .map((pair): [string, string] | null => {
            if (!Array.isArray(pair) || pair.length !== 2) return null
            const a = studentIdMap.get(pair[0])
            const b = studentIdMap.get(pair[1])
            return a && b && a !== b ? [a, b] : null
          })
          .filter((p): p is [string, string] => p !== null)
      : []

    const savedPresets = Array.isArray(groups.savedPresets)
      ? groups.savedPresets.map((preset) => ({
          ...preset,
          id: createId('preset'),
          teams: Array.isArray(preset.teams)
            ? remapGroupTeamIds(preset.teams, studentIdMap)
            : [],
        }))
      : []

    toolSlots.groups = {
      ...groups,
      excludedIds: Array.isArray(groups.excludedIds)
        ? groups.excludedIds
            .map((id) => studentIdMap.get(id))
            .filter((id): id is string => Boolean(id))
        : [],
      teams,
      lockedByTeam,
      keepApartPairs,
      savedPresets,
    }
  }

  return {
    id: createId('cls'),
    name: resolveUniqueClassName(cls.name, existingClasses),
    students,
    attendanceByDate,
    pointAwards,
    toolSlots,
  }
}

export function importClassFile(
  rawJson: string,
  existingClasses: Classroom[],
): { ok: true; classroom: Classroom } | { ok: false; message: string } {
  const parsed = parseZingifiedEnvelope(rawJson, 'class')
  if (!parsed.ok) return parsed

  const { schemaVersion, payload } = parsed
  const rawClass = payload.class
  const migrated = tryMigrateDocument({
    schemaVersion,
    classes: [rawClass],
    hooks: [],
    settings: {},
  })
  if (!migrated.ok) {
    return { ok: false, message: migrated.message }
  }
  const migratedClass = migrated.doc.classes[0]
  if (!migratedClass) {
    return { ok: false, message: 'Invalid Class data inside Class file.' }
  }

  return {
    ok: true,
    classroom: remapClassIds(migratedClass, existingClasses),
  }
}
