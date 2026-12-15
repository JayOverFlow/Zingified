import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  HardDriveDownload,
  Upload,
} from 'lucide-react'
import {
  getBackupOverdueDays,
  prepareBackupImport,
  readFileText,
  type PreparedBackupImport,
} from '../model/transfer'
import { DialogFrame, NativeDialog } from './NativeDialog'

interface BackupDialogProps {
  open: boolean
  onClose: () => void
  classCount: number
  hookCount: number
  lastBackupAt: string | null
  onExportBackup: () => Promise<void>
  onImportBackup: (
    prepared: PreparedBackupImport,
  ) => Promise<{ ok: true } | { ok: false; message: string }>
}

export function BackupDialog({
  open,
  onClose,
  classCount,
  hookCount,
  lastBackupAt,
  onExportBackup,
  onImportBackup,
}: BackupDialogProps) {
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [pendingImport, setPendingImport] =
    useState<PreparedBackupImport | null>(null)
  const cancelReplaceRef = useRef<HTMLButtonElement>(null)
  const overdueDays = getBackupOverdueDays(lastBackupAt)

  useEffect(() => {
    if (open) {
      setStatusMessage(null)
      setImportError(null)
      setPendingImport(null)
    }
  }, [open])

  useEffect(() => {
    if (pendingImport) {
      cancelReplaceRef.current?.focus()
    }
  }, [pendingImport])

  const handleExport = async () => {
    setExporting(true)
    setStatusMessage(null)
    setImportError(null)
    try {
      await onExportBackup()
      setStatusMessage('Backup downloaded (.zingified.json).')
    } finally {
      setExporting(false)
    }
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setImportError(null)
    setStatusMessage(null)
    try {
      const text = await readFileText(file)
      const result = await prepareBackupImport(text)
      if (!result.ok) {
        setImportError(result.message)
        return
      }
      setPendingImport(result.prepared)
    } catch {
      setImportError('Could not read the selected Backup file.')
    }
  }

  const handleConfirmReplace = async () => {
    if (!pendingImport) return
    setImporting(true)
    setImportError(null)
    try {
      const result = await onImportBackup(pendingImport)
      setPendingImport(null)
      if (!result.ok) {
        setImportError(result.message)
        return
      }
      setStatusMessage('Backup restored.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <>
      <NativeDialog
        open={open}
        onClose={onClose}
        labelledBy="backup-dialog-title"
      >
        <DialogFrame
          titleId="backup-dialog-title"
          title="Backup & Restore"
          onClose={onClose}
          widthClass="w-[min(92vw,560px)]"
          leading={
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] text-white">
              <HardDriveDownload className="h-5 w-5" aria-hidden="true" />
            </span>
          }
        >
          <div className="mt-5 space-y-4">
            <div
              className={`flex items-center gap-2.5 rounded-lg border-2 border-[#111111] px-3.5 py-2.5 text-sm font-semibold ${
                overdueDays !== null
                  ? 'bg-[#FFF7ED] text-[#C2410C]'
                  : 'bg-[#F7F5EE] text-[#111111]'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {overdueDays !== null
                  ? `Last backed up ${overdueDays} days ago`
                  : lastBackupAt
                    ? `Last backed up on ${new Date(lastBackupAt).toLocaleDateString()}`
                    : 'No Backup exported yet'}
              </span>
            </div>

            <section className="rounded-lg border-2 border-[#111111] bg-[#EFF6FF] p-4">
              <h2 className="text-base font-bold text-[#111111]">
                Export Full Backup
              </h2>
              <p className="mt-1 text-sm text-neutral-700">
                Saves all {classCount} Class(es), Rosters, Attendance, Points, all
                six Tool slots, {hookCount} Lesson Hook(s), and uploaded Mystery
                Zoom images into one{' '}
                <code className="font-mono-num">.zingified.json</code> file.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={exporting || importing}
                  onClick={handleExport}
                  className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {exporting
                      ? 'Preparing Backup…'
                      : 'Export Backup (.zingified.json)'}
                  </span>
                </button>
              </div>
            </section>

            <section className="rounded-lg border-2 border-[#111111] bg-[#F7F5EE] p-4">
              <h2 className="text-base font-bold text-[#111111]">
                Restore From Backup
              </h2>
              <p className="mt-1 text-sm text-neutral-700">
                Importing a Backup replaces all current Classes, Rosters, Points,
                Hooks, and uploaded images after confirmation.
              </p>
              <div className="mt-3">
                <label
                  htmlFor="import-backup-input"
                  className="tactile-press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold text-[#111111] shadow-[3px_3px_0_#111111] hover:bg-[#EFF6FF]"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Import Backup (.zingified.json)</span>
                </label>
                <input
                  id="import-backup-input"
                  type="file"
                  accept=".zingified.json,application/json"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </div>
            </section>

            {statusMessage && (
              <p className="flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#F0FDF4] px-3.5 py-2.5 text-sm font-bold text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{statusMessage}</span>
              </p>
            )}

            {importError && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#FEF2F2] px-3.5 py-2.5 text-sm font-bold text-[#DC2626]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{importError}</span>
              </p>
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#111111] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#2563EB] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Done
            </button>
          </div>
        </DialogFrame>
      </NativeDialog>

      <NativeDialog
        open={Boolean(pendingImport)}
        onClose={() => {
          if (!importing) setPendingImport(null)
        }}
        labelledBy="confirm-replace-title"
        lightDismiss={false}
      >
        <DialogFrame
          titleId="confirm-replace-title"
          title="Replace Everything With Backup?"
          onClose={() => {
            if (!importing) setPendingImport(null)
          }}
          widthClass="w-[min(92vw,460px)]"
          leading={
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#FEF2F2] text-[#DC2626]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
          }
        >
          <div className="mt-4 rounded-lg border-2 border-[#111111] bg-[#FEF2F2] p-4 text-sm font-semibold text-[#111111]">
            <p>
              This Backup contains{' '}
              <strong className="font-mono-num">
                {pendingImport?.doc.classes.length ?? 0}
              </strong>{' '}
              Class(es),{' '}
              <strong className="font-mono-num">
                {pendingImport?.doc.hooks.length ?? 0}
              </strong>{' '}
              Hook(s), and{' '}
              <strong className="font-mono-num">
                {pendingImport?.images.size ?? 0}
              </strong>{' '}
              image(s).
            </p>
            <p className="mt-2 font-bold text-[#DC2626]">
              All current Classes, Rosters, Points, Hooks, and uploaded images
              will be permanently replaced.
            </p>
          </div>

          <div className="mt-5 flex items-center justify-end gap-3">
            <button
              ref={cancelReplaceRef}
              type="button"
              autoFocus
              disabled={importing}
              onClick={() => setPendingImport(null)}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[4px_4px_0_#111111] hover:bg-[#EFF6FF] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importing}
              onClick={handleConfirmReplace}
              className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-[#DC2626] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
            >
              {importing ? 'Restoring…' : 'Replace Everything'}
            </button>
          </div>
        </DialogFrame>
      </NativeDialog>
    </>
  )
}

interface StorageQuotaDialogProps {
  open: boolean
  message: string
  onDismiss: () => void
  onExportBackup: () => Promise<void>
}

export function StorageQuotaDialog({
  open,
  message,
  onDismiss,
  onExportBackup,
}: StorageQuotaDialogProps) {
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState(false)

  useEffect(() => {
    if (open) {
      setExported(false)
    }
  }, [open])

  const handleExport = async () => {
    setExporting(true)
    try {
      await onExportBackup()
      setExported(true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <NativeDialog
      open={open}
      onClose={onDismiss}
      labelledBy="storage-quota-title"
      lightDismiss={false}
    >
      <DialogFrame
        titleId="storage-quota-title"
        title="Storage Full — Export a Backup Now"
        onClose={onDismiss}
        widthClass="w-[min(92vw,500px)]"
        leading={
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border-2 border-[#111111] bg-[#DC2626] text-white">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
        }
      >
        <div
          role="alert"
          className="mt-4 rounded-lg border-2 border-[#111111] bg-[#FEF2F2] p-4 text-sm font-bold text-[#DC2626]"
        >
          {message}
        </div>

        {exported && (
          <p className="mt-3 flex items-center gap-2 rounded-lg border-2 border-[#111111] bg-[#F0FDF4] px-3.5 py-2 text-sm font-bold text-[#16A34A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Backup downloaded (.zingified.json).</span>
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onDismiss}
            className="tactile-press min-h-11 rounded-md border-2 border-[#111111] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#111111] hover:bg-[#F7F5EE] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            Dismiss
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] hover:bg-[#1D4ED8] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {exporting
                ? 'Preparing Backup…'
                : 'Export Backup (.zingified.json)'}
            </span>
          </button>
        </div>
      </DialogFrame>
    </NativeDialog>
  )
}
