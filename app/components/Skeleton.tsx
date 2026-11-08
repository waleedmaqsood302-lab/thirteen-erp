export function Skeleton({ height = 96, style }: { height?: number | string; style?: React.CSSProperties }) {
  return <div className="skeleton" style={{ height, width: '100%', ...style }} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }} aria-busy="true" aria-label="Loading">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
        <Skeleton /><Skeleton /><Skeleton /><Skeleton />
      </div>
      <Skeleton height={240} />
      <Skeleton height={180} />
    </div>
  );
}
