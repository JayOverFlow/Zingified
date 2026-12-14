import { useState } from 'react'
import { Pencil, Plus, Presentation, Settings2, Users } from 'lucide-react'
import { AVATAR_OPTIONS } from '../model/avatars'
import { getAttendanceSummary, getStudentPoints } from '../model/classroom'
import type { AvatarId, Classroom, Student } from '../model/types'
import { DoodleAvatar } from './DoodleAvatar'
import { StudentModal } from './StudentModal'

interface RosterToolProps {
  activeClass: Classroom
  manageMode: boolean
  onChangeManageMode: (manage: boolean) => void
  onAddStudent: (name: string, avatar: AvatarId) => string | null
  onUpdateStudent: (studentId: string, name: string, avatar: AvatarId) => string | null
  onDeleteStudent: (studentId: string) => void
  onAwardPoint: (studentId: string) => void
}

export function RosterModeToggle({
  manageMode,
  onChangeManageMode,
}: {
  manageMode: boolean
  onChangeManageMode: (manage: boolean) => void
}) {
  return (
    <div
      className="inline-flex rounded-md border-2 border-[#111111] bg-white p-0.5 text-[#111111] shadow-[3px_3px_0_#111111]"
      role="group"
      aria-label="Workspace mode"
    >
      <button
        type="button"
        onClick={() => onChangeManageMode(false)}
        aria-pressed={!manageMode}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-xs font-bold uppercase ${
          !manageMode ? 'bg-[#111111] text-[#60A5FA]' : 'text-[#111111] hover:bg-[#EFF6FF]'
        }`}
      >
        <Presentation className="h-4 w-4" aria-hidden="true" />
        Classroom
      </button>
      <button
        type="button"
        onClick={() => onChangeManageMode(true)}
        aria-pressed={manageMode}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-xs font-bold uppercase ${
          manageMode ? 'bg-[#111111] text-[#60A5FA]' : 'text-[#111111] hover:bg-[#EFF6FF]'
        }`}
      >
        <Settings2 className="h-4 w-4" aria-hidden="true" />
        Manage Roster
      </button>
    </div>
  )
}

export function RosterTool({
  activeClass,
  manageMode,
  onChangeManageMode,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onAwardPoint,
}: RosterToolProps) {
  const [modalState, setModalState] = useState<{
    open: boolean
    mode: 'add' | 'edit'
    student: Student | null
  }>({ open: false, mode: 'add', student: null })

  const students = activeClass.students
  const summary = getAttendanceSummary(activeClass)

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-xl border-[3px] border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111]">
        <div
          className={`absolute top-0 left-0 h-full w-3 border-r-[3px] border-[#111111] ${
            manageMode ? 'bg-[#111111]' : 'bg-[#2563EB]'
          }`}
          aria-hidden="true"
        />

        <div className="flex flex-wrap items-center justify-between gap-4 pl-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-neutral-600 uppercase">
              {manageMode ? 'Manage Roster Mode' : activeClass.name}
            </p>
            <p className="font-mono-num text-3xl font-extrabold tracking-tight sm:text-4xl">
              {summary.here}
              <span className="text-xl text-neutral-500">/{summary.total}</span>
              <span className="font-space ml-2 text-xl font-bold tracking-normal uppercase">
                Here
              </span>
            </p>
          </div>

          {manageMode && (
            <button
              type="button"
              onClick={() => setModalState({ open: true, mode: 'add', student: null })}
              className="tactile-press inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-5 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Add Student
            </button>
          )}
        </div>

        <p className="mt-2.5 pl-4 text-xs font-semibold text-neutral-600">
          {manageMode
            ? 'Add, rename, change avatars, or permanently delete Students. Switch back to Classroom when projecting.'
            : 'Classroom view keeps editing controls hidden while projecting.'}
        </p>
      </section>

      <section aria-label="Roster">
        {students.length === 0 && !manageMode ? (
          <div className="rounded-xl border-[3px] border-dashed border-[#111111] bg-white p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border-2 border-[#111111] bg-[#EFF6FF] text-[#2563EB]">
              <Users className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-xl font-bold">No Students in {activeClass.name} yet</h2>
            <p className="mt-1 text-sm font-medium text-neutral-600">
              Switch to Manage Roster to add Students to this Class.
            </p>
            <button
              type="button"
              onClick={() => onChangeManageMode(true)}
              className="tactile-press mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-[#111111] bg-[#2563EB] px-4 text-sm font-bold text-white shadow-[4px_4px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              Open Manage Roster
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {manageMode && (
              <button
                type="button"
                onClick={() => setModalState({ open: true, mode: 'add', student: null })}
                className="tactile-press flex min-h-[190px] flex-col items-center justify-center gap-2 rounded-xl border-[3px] border-dashed border-[#2563EB] bg-[#EFF6FF] p-4 text-[#2563EB] hover:bg-white"
              >
                <Plus className="h-8 w-8" aria-hidden="true" />
                <span className="text-sm font-bold uppercase">Add Student</span>
              </button>
            )}

            {students.map((student) => {
              const points = getStudentPoints(activeClass, student.id)
              return (
                <div
                  key={student.id}
                  className="flex flex-col overflow-hidden rounded-xl border-[3px] border-[#111111] bg-white shadow-[4px_4px_0_#111111]"
                >
                  <div className="flex items-center justify-between gap-1 px-2.5 pt-2.5">
                    {manageMode ? (
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({ open: true, mode: 'edit', student })
                        }
                        aria-label={`Edit ${student.name}`}
                        className="tactile-press inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border-2 border-[#111111] bg-[#F7F5EE] px-2.5 text-xs font-bold shadow-[3px_3px_0_#111111] hover:bg-[#111111] hover:text-[#60A5FA] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit / Delete
                      </button>
                    ) : (
                      <>
                        <span className="rounded border-2 border-[#111111] bg-white px-2 py-0.5 font-mono-num text-sm font-extrabold">
                          {points} pts
                        </span>
                        <button
                          type="button"
                          onClick={() => onAwardPoint(student.id)}
                          aria-label={`Award +1 Point to ${student.name}`}
                          className="tactile-press flex min-h-11 min-w-11 items-center justify-center rounded-md border-2 border-[#111111] bg-[#2563EB] font-mono-num text-sm font-extrabold text-white shadow-[2px_2px_0_#111111] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                        >
                          +1
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col items-center px-3 py-4 text-center">
                    <div className="overflow-hidden rounded-full border-2 border-[#111111] bg-white">
                      <DoodleAvatar
                        avatar={student.avatar}
                        size={74}
                        accent="#2563EB"
                      />
                    </div>
                    <span className="mt-2.5 line-clamp-1 text-lg font-bold tracking-tight sm:text-xl">
                      {student.name}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <StudentModal
        open={modalState.open}
        mode={modalState.mode}
        student={modalState.student}
        defaultAvatar={
          AVATAR_OPTIONS[students.length % AVATAR_OPTIONS.length].id
        }
        onClose={() => setModalState((s) => ({ ...s, open: false }))}
        onSave={(name, avatar) =>
          modalState.mode === 'add'
            ? onAddStudent(name, avatar)
            : modalState.student
              ? onUpdateStudent(modalState.student.id, name, avatar)
              : null
        }
        onDelete={onDeleteStudent}
      />
    </div>
  )
}
