// Soft drifting water-line used as a quiet brand motif (hero card, auth screens).
export function Wave({ height = 90, opacity = 1, fill = 'var(--accent-soft)', style }: { height?: number; opacity?: number; fill?: string; style?: React.CSSProperties }) {
  const d = 'M0 60 C150 20 300 100 450 60 S750 20 900 60 S1050 100 1200 60 V120 H0Z';
  return (
    <div aria-hidden style={{ overflow: 'hidden', height, width: '100%', pointerEvents: 'none', opacity, ...style }}>
      <svg className="wave-drift" width="200%" height="100%" viewBox="0 0 2400 120" preserveAspectRatio="none" style={{ display: 'block' }}>
        <path d={d} fill={fill} />
        <path d={d} transform="translate(1200 0)" fill={fill} />
        <path d={d} transform="translate(-300 14)" fill={fill} opacity=".7" />
        <path d={d} transform="translate(900 14)" fill={fill} opacity=".7" />
      </svg>
    </div>
  );
}
