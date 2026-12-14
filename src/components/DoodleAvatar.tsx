import type { AvatarId } from '../model/types'

interface DoodleAvatarProps {
  avatar: AvatarId
  size?: number
  className?: string
  bg?: string
  accent?: string
}

/**
 * Built-in hand-drawn doodle SVG portrait. Zero yellow anywhere.
 */
export function DoodleAvatar({
  avatar,
  size = 56,
  className = '',
  bg = '#FFFFFF',
  accent = '#2563EB',
}: DoodleAvatarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" fill={bg} />
      <path
        d="M14 62C15.5 50 22 46 32 46C42 46 48.5 50 50 62"
        fill="#FFFFFF"
        stroke="#111111"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M28 43V48M36 43V48" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="30" r="14" fill="#FFFFFF" stroke="#111111" strokeWidth="2.5" />
      <path
        d="M18 29C15.5 29 15.5 34 18.5 34M46 29C48.5 29 48.5 34 45.5 34"
        stroke="#111111"
        strokeWidth="2.3"
        strokeLinecap="round"
      />

      {avatar === 'beanie' && (
        <>
          <path
            d="M18 25C18 14 24 10 32 10C40 10 46 14 46 25Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect
            x="16.5"
            y="21"
            width="31"
            height="6"
            rx="3"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <path d="M23 21V27M29 21V27M35 21V27M41 21V27" stroke="#111111" strokeWidth="1.8" />
          <circle cx="32" cy="8" r="3" fill="#111111" />
          <path
            d="M17 34C13 36 14 41 18 41M47 34C51 36 50 41 46 41"
            stroke="#111111"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </>
      )}

      {avatar === 'glasses' && (
        <>
          <path
            d="M18 25C19 15 26 11 33 12C41 12 46 17 46 25C42 20 37 19 32 19C26 19 21 21 18 25Z"
            fill="#111111"
          />
          <rect
            x="21"
            y="26"
            width="9"
            height="7"
            rx="2.5"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.2"
          />
          <rect
            x="34"
            y="26"
            width="9"
            height="7"
            rx="2.5"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.2"
          />
          <path d="M30 29.5H34" stroke="#111111" strokeWidth="2.2" />
        </>
      )}

      {avatar === 'curly' && (
        <>
          <path
            d="M16 29C12 25 13 18 18 17C19 11 26 9 32 11C38 9 45 11 46 17C51 18 52 25 48 29C46 23 41 20 32 20C23 20 18 23 16 29Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M22 15C24 13 27 14 27 16M37 15C39 13 42 14 42 16"
            stroke="#111111"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {avatar === 'cap' && (
        <>
          <path
            d="M18 24C19 14 25 11 32 11C39 11 45 14 46 24Z"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <path d="M16 24H51" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 11V24" stroke="#111111" strokeWidth="2" />
        </>
      )}

      {avatar === 'braids' && (
        <>
          <path
            d="M18 27C18 16 24 12 32 12C40 12 46 16 46 27C41 21 36 20 32 20C28 20 23 21 18 27Z"
            fill="#111111"
          />
          <circle cx="15" cy="36" r="3.5" fill="#FFFFFF" stroke="#111111" strokeWidth="2.2" />
          <circle cx="15" cy="43" r="3" fill="#FFFFFF" stroke="#111111" strokeWidth="2.2" />
          <circle cx="49" cy="36" r="3.5" fill="#FFFFFF" stroke="#111111" strokeWidth="2.2" />
          <circle cx="49" cy="43" r="3" fill="#FFFFFF" stroke="#111111" strokeWidth="2.2" />
        </>
      )}

      {avatar === 'stars' && (
        <>
          <path
            d="M17 26C19 15 26 12 32 12C39 12 45 16 47 26"
            stroke="#111111"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M19 25C23 20 29 19 35 20C40 21 43 23 45 25"
            stroke="#111111"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M32 6L33.8 10L38 10.5L34.8 13.3L35.7 17.5L32 15.3L28.3 17.5L29.2 13.3L26 10.5L30.2 10L32 6Z"
            fill={accent}
            stroke="#111111"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </>
      )}

      <circle cx="26" cy="30" r="2" fill="#111111" />
      <circle cx="38" cy="30" r="2" fill="#111111" />
      <path
        d="M27.5 36C29 38.5 35 38.5 36.5 36"
        stroke="#111111"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  )
}
