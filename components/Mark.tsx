export function Mark({ s }: { s: number }) {
  return (
    <div style={{ width: s, height: s, background: "#0f3d3e", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={s * 0.7} height={s * 0.7} viewBox="0 0 100 100">
        <polyline points="6,56 28,56 38,30 52,78 62,46 70,56 94,56" fill="none" stroke="#ff5a36" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
