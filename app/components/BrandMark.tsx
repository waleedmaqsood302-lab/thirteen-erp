export function BrandMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Thirteen">
      <defs>
        <linearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f766e" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#bm-g)" />
      <circle cx="36" cy="11" r="3.2" fill="#fff" opacity=".35" />
      <circle cx="40" cy="19" r="1.8" fill="#fff" opacity=".28" />
      <text x="24" y="31.5" textAnchor="middle" fontSize="21" fontWeight="800" fill="#fff" style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.04em' }}>13</text>
    </svg>
  );
}
