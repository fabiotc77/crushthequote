import { useId } from 'react'
import type { PhoneCountryCode } from '../lib/phone'

/**
 * Small hand-drawn inline SVG flags. Emoji flags do not render on
 * Windows/Chrome (they degrade to two-letter codes), so the country
 * picker draws its own flags instead of relying on the OS emoji font.
 */
export function CountryFlag({ code }: { code: PhoneCountryCode }) {
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '')
  const clipId = `flag-clip-${rawId}`

  return (
    <svg
      className="country-flag"
      viewBox="0 0 24 16"
      width="24"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <rect width="24" height="16" rx="2.5" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {code === 'US' && (
          <>
            <rect width="24" height="16" fill="#fff" />
            {[0, 2, 4, 6, 8, 10, 12].map((y) => (
              <rect key={y} y={y * (16 / 13)} width="24" height={16 / 13} fill="#b22234" />
            ))}
            <rect width="10.5" height={16 * (7 / 13)} fill="#3c3b6e" />
            {[1.8, 4.4, 7, 9.2].map((x) =>
              [1.6, 3.8, 6].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="0.62" fill="#fff" />
              )),
            )}
          </>
        )}
        {code === 'BR' && (
          <>
            <rect width="24" height="16" fill="#009739" />
            <path d="M12 1.6 L22.2 8 L12 14.4 L1.8 8 Z" fill="#fedD00" />
            <circle cx="12" cy="8" r="3.55" fill="#012169" />
            <path d="M8.7 6.7 Q12 8.9 15.4 7.5 L15.6 8.5 Q12.1 10 8.9 7.8 Z" fill="#fff" />
          </>
        )}
        {code === 'ES' && (
          <>
            <rect width="24" height="16" fill="#aa151b" />
            <rect y="4" width="24" height="8" fill="#f1bf00" />
            <rect x="5.4" y="6.2" width="2.6" height="3.6" rx="0.5" fill="#aa151b" />
          </>
        )}
        {code === 'FR' && (
          <>
            <rect width="8" height="16" fill="#0055a4" />
            <rect x="8" width="8" height="16" fill="#fff" />
            <rect x="16" width="8" height="16" fill="#ef4135" />
          </>
        )}
        {code === 'CA' && (
          <>
            <rect width="24" height="16" fill="#fff" />
            <rect width="5.5" height="16" fill="#d80621" />
            <rect x="18.5" width="5.5" height="16" fill="#d80621" />
            <path
              d="M12 2.6 L13 5 L15.2 4 L14.3 6.4 L16.4 6.8 L14.4 8.6 L15.4 10.6 L12.8 9.7 L12.8 13 L11.2 13 L11.2 9.7 L8.6 10.6 L9.6 8.6 L7.6 6.8 L9.7 6.4 L8.8 4 L11 5 Z"
              fill="#d80621"
            />
          </>
        )}
        {code === 'AU' && (
          <>
            <rect width="24" height="16" fill="#00247d" />
            <path d="M0 0 L12 8 M12 0 L0 8" stroke="#fff" strokeWidth="1.7" />
            <path d="M0 0 L12 8 M12 0 L0 8" stroke="#cf142b" strokeWidth="0.7" />
            <path d="M6 0 V8 M0 4 H12" stroke="#fff" strokeWidth="2.6" />
            <path d="M6 0 V8 M0 4 H12" stroke="#cf142b" strokeWidth="1.5" />
            <circle cx="6" cy="12.2" r="1.25" fill="#fff" />
            <circle cx="18" cy="3" r="0.85" fill="#fff" />
            <circle cx="20.6" cy="6.4" r="0.85" fill="#fff" />
            <circle cx="17.2" cy="8.6" r="0.85" fill="#fff" />
            <circle cx="19.4" cy="12.4" r="0.95" fill="#fff" />
          </>
        )}
        {code === 'GB' && (
          <>
            <rect width="24" height="16" fill="#012169" />
            <path d="M0 0 L24 16 M24 0 L0 16" stroke="#fff" strokeWidth="3.2" />
            <path d="M0 0 L24 16 M24 0 L0 16" stroke="#c8102e" strokeWidth="1.1" />
            <path d="M12 0 V16 M0 8 H24" stroke="#fff" strokeWidth="5.2" />
            <path d="M12 0 V16 M0 8 H24" stroke="#c8102e" strokeWidth="3.1" />
          </>
        )}
      </g>
      <rect width="24" height="16" rx="2.5" fill="none" stroke="rgba(16,24,40,.18)" />
    </svg>
  )
}
