import {
  Users,
  Shuffle,
  LayoutGrid,
  Timer,
  Trophy,
  Sparkles,
} from 'lucide-react'
import type { ToolId } from './leaderboardData'

export function ToolIcon({
  id,
  className = 'h-5 w-5',
}: {
  id: ToolId
  className?: string
}) {
  switch (id) {
    case 'roster':
      return <Users className={className} aria-hidden="true" />
    case 'picker':
      return <Shuffle className={className} aria-hidden="true" />
    case 'groups':
      return <LayoutGrid className={className} aria-hidden="true" />
    case 'timer':
      return <Timer className={className} aria-hidden="true" />
    case 'leaderboard':
      return <Trophy className={className} aria-hidden="true" />
    case 'hooks':
      return <Sparkles className={className} aria-hidden="true" />
  }
}
