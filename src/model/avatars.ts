import type { AvatarId } from './types'

export interface AvatarOption {
  id: AvatarId
  label: string
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'beanie', label: 'Beanie' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'curly', label: 'Curly' },
  { id: 'cap', label: 'Cap' },
  { id: 'braids', label: 'Braids' },
  { id: 'stars', label: 'Star' },
]

export function isAvatarId(value: unknown): value is AvatarId {
  return AVATAR_OPTIONS.some((opt) => opt.id === value)
}
