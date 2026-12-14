import type { ToolId } from './types'

export interface ToolDefinition {
  id: ToolId
  label: string
  shortLabel: string
  description: string
}

export const TOOLS: ToolDefinition[] = [
  {
    id: 'roster',
    label: 'Roster & Attendance',
    shortLabel: 'Roster',
    description: 'Manage your Class Roster and track daily attendance.',
  },
  {
    id: 'picker',
    label: 'Name Picker',
    shortLabel: 'Picker',
    description: 'Pick Students fairly with six animated classroom stages.',
  },
  {
    id: 'groups',
    label: 'Group Maker',
    shortLabel: 'Groups',
    description: 'Deal balanced teams, swap seats, and track team scores.',
  },
  {
    id: 'timer',
    label: 'Timer',
    shortLabel: 'Timer',
    description: 'Projector countdown stage with fuse bar and alarms.',
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    shortLabel: 'Leaders',
    description: 'Live race bars, Quick-Award pad, and Top 5 Stage.',
  },
  {
    id: 'hooks',
    label: 'Lesson Hooks',
    shortLabel: 'Hooks',
    description: 'Build and play lesson teasers before revealing the topic.',
  },
]
