import type { ToolId } from './types'

export interface ToolDefinition {
  id: ToolId
  label: string
  description: string
}

export const TOOLS: ToolDefinition[] = [
  {
    id: 'roster',
    label: 'Roster & Attendance',
    description: 'Manage your Class Roster and track daily attendance.',
  },
  {
    id: 'picker',
    label: 'Name Picker',
    description: 'Pick Students fairly with six animated classroom stages.',
  },
  {
    id: 'groups',
    label: 'Group Maker',
    description: 'Deal balanced teams, swap seats, and award team Points.',
  },
  {
    id: 'timer',
    label: 'Timer',
    description: 'Projector countdown stage with fuse bar and alarms.',
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    description: 'Live race bars, Quick-Award pad, and Top 5 Stage.',
  },
  {
    id: 'hooks',
    label: 'Lesson Hooks',
    description: 'Build and play lesson teasers before revealing the topic.',
  },
]
