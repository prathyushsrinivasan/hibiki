import { useMemo } from "react";
export default function TrimWaveform({
  buffer,
  start,
  end,
  onStart,
  onEnd,
}: {
  buffer: AudioBuffer;
  start: number;
  end: number;
  onStart: (v: number) => void;
  onEnd: (v: number) => void;
}) {
  const bars = useMemo(() => {
    const data = buffer.getChannelData(0);
    return Array.from({ length: 180 }, (_, i) => {
      let peak = 0;
      const a = Math.floor((i * data.length) / 180),
        b = Math.floor(((i + 1) * data.length) / 180);
      const step = Math.max(1, Math.floor((b - a) / 80));
      for (let j = a; j < b; j += step)
        peak = Math.max(peak, Math.abs(data[j]));
      return peak;
    });
  }, [buffer]);
  function snap(time: number) {
    const data = buffer.getChannelData(0),
      radius = Math.floor(buffer.sampleRate * 0.08),
      center = Math.floor(time * buffer.sampleRate);
    let best = center,
      energy = Infinity;
    for (
      let i = Math.max(0, center - radius);
      i < Math.min(data.length - 64, center + radius);
      i += 64
    ) {
      let sum = 0;
      for (let j = 0; j < 64; j++) sum += data[i + j] * data[i + j];
      if (sum < energy) {
        energy = sum;
        best = i;
      }
    }
    return Math.max(0, Math.min(buffer.duration, best / buffer.sampleRate));
  }
  return (
    <div className="trim-waveform">
      <svg
        viewBox="0 0 720 90"
        role="img"
        aria-label="Source waveform with the selected passage highlighted"
      >
        <rect
          x={Math.max(0, start / buffer.duration) * 720}
          y="0"
          width={Math.max(0, (end - start) / buffer.duration) * 720}
          height="90"
          fill="#d7ef97"
        />
        {bars.map((v, i) => (
          <line
            key={i}
            x1={i * 4 + 2}
            x2={i * 4 + 2}
            y1={45 - Math.max(2, v * 42)}
            y2={45 + Math.max(2, v * 42)}
            stroke="#41664b"
            strokeWidth="2"
          />
        ))}
      </svg>
      <label>
        Selection start{" "}
        <input
          aria-label="Selection start"
          type="range"
          min="0"
          max={buffer.duration}
          step="0.01"
          value={Math.max(0, start)}
          onChange={(e) =>
            onStart(Math.min(Number(e.target.value), Math.max(0, end - 0.3)))
          }
        />
      </label>
      <label>
        Selection end{" "}
        <input
          aria-label="Selection end"
          type="range"
          min="0"
          max={buffer.duration}
          step="0.01"
          value={Math.max(0, end)}
          onChange={(e) => onEnd(Math.max(Number(e.target.value), start + 0.3))}
        />
      </label>
      <button
        className="button secondary"
        onClick={() => {
          const a = snap(start),
            b = snap(end);
          if (b - a >= 0.3 && b - a <= 30) {
            onStart(a);
            onEnd(b);
          }
        }}
      >
        Snap edges to nearby quiet
      </button>
    </div>
  );
}
