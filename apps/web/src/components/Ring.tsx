/** Anillo de progreso (como `BRing` de iOS): el trazo va centrado sobre el círculo de `size`, así que sobresale del marco. */
export function Ring({ percent, label, size = 76 }: { percent: number; label: string; size?: number }) {
  const r = size / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(Math.max(percent, 0), 100);
  const stroke = size * 0.12;
  return (
    <div className="ring" role="img" aria-label={label} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={r} cy={r} r={r} className="ring__track" style={{ strokeWidth: stroke }} />
        <circle
          cx={r}
          cy={r}
          r={r}
          className="ring__fill"
          style={{ strokeWidth: stroke, strokeDasharray: `${(c * p) / 100} ${c}` }}
        />
      </svg>
      <span style={{ fontSize: size * 0.2 }}>{percent} %</span>
    </div>
  );
}
