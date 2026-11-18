import { memo } from "react";
function Wave({
  values,
  active = false,
}: {
  values?: number[];
  active?: boolean;
}) {
  const bars =
    values ??
    Array.from(
      { length: 65 },
      (_, i) => 0.14 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 0.7,
    );
  const peak = Math.max(...bars, 0.001);
  return (
    <div className={`wave ${active ? "wave-active" : ""}`} aria-hidden="true">
      {bars.map((v, i) => (
        <i
          key={i}
          style={{
            height: `${Math.max(8, Math.min(100, (v / peak) * 92))}%`,
            animationDelay: `${i * 19}ms`,
          }}
        />
      ))}
    </div>
  );
}

export default memo(Wave);
