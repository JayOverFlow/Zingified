import type { PickerSkinId } from '../../model/types'

export function SkinThumb({ skin }: { skin: PickerSkinId }) {
  switch (skin) {
    case 'slot':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="18"
            y="10"
            width="120"
            height="80"
            rx="10"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="4"
          />
          <rect
            x="28"
            y="18"
            width="100"
            height="16"
            rx="4"
            fill="#F7F5EE"
            stroke="#111111"
            strokeWidth="2"
            opacity="0.6"
          />
          <rect
            x="26"
            y="38"
            width="104"
            height="24"
            rx="5"
            fill="#EFF6FF"
            stroke="#2563EB"
            strokeWidth="3.5"
          />
          <polygon points="22,50 30,45 30,55" fill="#2563EB" />
          <polygon points="134,50 126,45 126,55" fill="#2563EB" />
          <text
            x="78"
            y="54"
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill="#111111"
          >
            MIDDLE WINS
          </text>
          <rect
            x="28"
            y="66"
            width="100"
            height="16"
            rx="4"
            fill="#F7F5EE"
            stroke="#111111"
            strokeWidth="2"
            opacity="0.6"
          />
          <path
            d="M138 56 H156 V32"
            stroke="#111111"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <circle
            cx="156"
            cy="26"
            r="10"
            fill="#DC2626"
            stroke="#111111"
            strokeWidth="3.5"
          />
        </svg>
      )
    case 'wheel':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <circle
            cx="90"
            cy="54"
            r="36"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="4"
          />
          <path
            d="M90 54 L90 18 A36 36 0 0 1 126 54 Z"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="3"
          />
          <path
            d="M90 54 L126 54 A36 36 0 0 1 90 90 Z"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="3"
          />
          <path
            d="M90 54 L90 90 A36 36 0 0 1 54 54 Z"
            fill="#7C3AED"
            stroke="#111111"
            strokeWidth="3"
          />
          <path
            d="M90 54 L54 54 A36 36 0 0 1 90 18 Z"
            fill="#F7F5EE"
            stroke="#111111"
            strokeWidth="3"
          />
          <circle
            cx="90"
            cy="54"
            r="10"
            fill="#111111"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <path
            d="M90 22 L82 8 H98 Z"
            fill="#DC2626"
            stroke="#111111"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      )
    case 'cards':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="28"
            y="20"
            width="44"
            height="62"
            rx="8"
            fill="#7C3AED"
            stroke="#111111"
            strokeWidth="3.5"
            transform="rotate(-10 50 51)"
          />
          <rect
            x="108"
            y="20"
            width="44"
            height="62"
            rx="8"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="3.5"
            transform="rotate(10 130 51)"
          />
          <rect
            x="68"
            y="14"
            width="46"
            height="68"
            rx="8"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="4"
          />
          <text
            x="91"
            y="58"
            textAnchor="middle"
            fontSize="28"
            fontWeight="800"
            fill="#FFFFFF"
          >
            ?
          </text>
        </svg>
      )
    case 'gacha':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <path
            d="M58 48 C58 20 122 20 122 48 Z"
            fill="#EFF6FF"
            stroke="#111111"
            strokeWidth="4"
          />
          <circle
            cx="78"
            cy="38"
            r="8"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="96"
            cy="36"
            r="8"
            fill="#E11D48"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="106"
            cy="44"
            r="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect
            x="52"
            y="48"
            width="76"
            height="40"
            rx="8"
            fill="#E11D48"
            stroke="#111111"
            strokeWidth="4"
          />
          <circle
            cx="90"
            cy="68"
            r="11"
            fill="#FFFFFF"
            stroke="#111111"
            strokeWidth="3"
          />
          <line
            x1="82"
            y1="68"
            x2="98"
            y2="68"
            stroke="#2563EB"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'race':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="18"
            y="16"
            width="144"
            height="68"
            rx="8"
            fill="#F7F5EE"
            stroke="#111111"
            strokeWidth="4"
          />
          <line
            x1="18"
            y1="39"
            x2="162"
            y2="39"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <line
            x1="18"
            y1="62"
            x2="162"
            y2="62"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <rect x="138" y="18" width="10" height="64" fill="#111111" />
          <circle
            cx="116"
            cy="27"
            r="7"
            fill="#EA580C"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="92"
            cy="50"
            r="7"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="2.5"
          />
          <circle
            cx="105"
            cy="73"
            r="7"
            fill="#16A34A"
            stroke="#111111"
            strokeWidth="2.5"
          />
        </svg>
      )
    case 'claw':
      return (
        <svg viewBox="0 0 180 100" className="h-24 w-full" aria-hidden="true">
          <rect
            x="28"
            y="12"
            width="124"
            height="76"
            rx="10"
            fill="#EFF6FF"
            stroke="#111111"
            strokeWidth="4"
          />
          <line
            x1="36"
            y1="22"
            x2="144"
            y2="22"
            stroke="#111111"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect
            x="78"
            y="16"
            width="24"
            height="12"
            rx="3"
            fill="#2563EB"
            stroke="#111111"
            strokeWidth="3"
          />
          <line
            x1="90"
            y1="28"
            x2="90"
            y2="48"
            stroke="#111111"
            strokeWidth="3"
          />
          <path
            d="M90 48 L74 60 L80 72 M90 48 L106 60 L100 72"
            stroke="#111111"
            strokeWidth="3.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="90"
            cy="70"
            r="10"
            fill="#0D9488"
            stroke="#111111"
            strokeWidth="3"
          />
        </svg>
      )
  }
}
