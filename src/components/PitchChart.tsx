import { memo, useMemo } from "react";
import type { Analysis, PitchPoint } from "../audio";
import { median, semitones } from "../audio";
type Props = {
  reference: Analysis | null;
  referenceLabel?: string;
  attempt: Analysis | null;
  baseline?: Analysis | null;
  live: PitchPoint[];
  absolute: boolean;
  cursor: number;
  showCursor?: boolean;
  cursorColor?: string;
  normalized?: boolean;
  cursorDuration?: number;
  onSeek?: (time: number) => void;
  selection?: {
    start: number;
    end: number;
    onChange: (start: number, end: number) => void;
  };
};
function PitchChart({
  reference,
  referenceLabel = "Native example",
  attempt,
  baseline,
  live,
  absolute,
  cursor,
  showCursor = false,
  cursorColor = "#193e33",
  normalized = false,
  cursorDuration,
  onSeek,
  selection,
}: Props) {
  const contours = useMemo(() => {
    const values = (analysis: Analysis | null | undefined) =>
      analysis
        ? absolute
          ? analysis.points.map((p) => p.hz)
          : semitones(analysis)
        : [];
    return {
      r: values(reference),
      a: values(attempt),
      b: values(baseline),
    };
  }, [reference, attempt, baseline, absolute]);
  const l = useMemo(() => {
    const center = median(live.flatMap((p) => (p.hz ? [p.hz] : []))) || 180;
    return live.map((p) =>
      p.hz ? (absolute ? p.hz : 12 * Math.log2(p.hz / center)) : null,
    );
  }, [live, absolute]);
  const { r, a, b } = contours;
  const values = [...r, ...a, ...b, ...l].filter(
    (v): v is number => v !== null,
  );
  const lo = absolute
    ? Math.max(0, Math.floor(Math.min(...values, 100) / 50) * 50)
    : Math.min(-10, Math.floor(Math.min(...values, -10) / 5) * 5);
  const hi = absolute
    ? Math.ceil(Math.max(...values, 300) / 50) * 50
    : Math.max(10, Math.ceil(Math.max(...values, 10) / 5) * 5);
  const maxTime = Math.max(
    reference?.duration ?? 2,
    attempt?.duration ?? 0,
    baseline?.duration ?? 0,
    live.at(-1)?.t ?? 0,
  );
  const width = 650,
    left = 100,
    right = 610,
    plot = right - left;
  const selectionDuration = normalized
    ? (reference?.duration ?? maxTime)
    : maxTime;
  function path(
    points: PitchPoint[],
    values: (number | null)[],
    duration: number,
  ) {
    let d = "",
      open = false;
    points.forEach((p, i) => {
      const v = values[i];
      if (v == null) {
        open = false;
        return;
      }
      const x = left + (p.t / (normalized ? duration : maxTime)) * plot;
      const y = 175 - ((v - lo) / (hi - lo)) * 140;
      d += `${open ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)} `;
      open = true;
    });
    return d;
  }
  return (
    <div className="pitch-chart">
      <div
        className="pitch-legend"
        role="group"
        aria-label="Pitch chart legend"
      >
        {reference && (
          <span>
            <i className="pitch-key reference-key" />
            {referenceLabel}
          </span>
        )}
        {(attempt || live.length > 0) && (
          <span>
            <i className="pitch-key attempt-key" />
            Your voice
          </span>
        )}
        {baseline && (
          <span>
            <i className="pitch-key baseline-key" />
            Past attempt
          </span>
        )}
        {showCursor && (
          <span>
            <i className="pitch-key" style={{ background: cursorColor }} />
            Playback position
          </span>
        )}
      </div>
      <div className="pitch-plot">
        <svg
          viewBox={`0 0 ${width} 225`}
          role="img"
          aria-label={`Pitch ${normalized ? "at normalized phrase positions" : "over elapsed time"}. Green: ${referenceLabel}. Orange: your voice. Dotted blue: past attempt. Gaps indicate unvoiced or undetected pitch.`}
          style={
            onSeek ? { touchAction: "pan-y", cursor: "pointer" } : undefined
          }
          onPointerMove={(e) => {
            if (onSeek && e.currentTarget.hasPointerCapture(e.pointerId)) {
              const rect = e.currentTarget.getBoundingClientRect();
              onSeek(
                Math.max(
                  0,
                  Math.min(
                    1,
                    (((e.clientX - rect.left) / rect.width) * width - left) /
                      plot,
                  ),
                ) *
                  (normalized
                    ? (cursorDuration ?? reference?.duration ?? 2)
                    : maxTime),
              );
            }
          }}
          onPointerDown={
            onSeek
              ? (e) => {
                  if (e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  const fraction = Math.max(
                    0,
                    Math.min(
                      1,
                      (((e.clientX - rect.left) / rect.width) * width - left) /
                        plot,
                    ),
                  );
                  onSeek(
                    fraction *
                      (normalized
                        ? (cursorDuration ?? reference?.duration ?? 2)
                        : maxTime),
                  );
                }
              : undefined
          }
        >
          {selection && (
            <rect
              x={left + (selection.start / selectionDuration) * plot}
              y="25"
              width={
                ((selection.end - selection.start) / selectionDuration) * plot
              }
              height="158"
              fill="#35704e"
              opacity="0.12"
            />
          )}
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <line
                x1={left}
                x2={right}
                y1={35 + i * 35}
                y2={35 + i * 35}
                stroke="#d5ddcf"
                strokeDasharray="3 5"
              />
              <text x={left - 12} y={39 + i * 35} textAnchor="end">
                {Math.round(hi - ((hi - lo) * i) / 4)}
                {absolute ? "" : " st"}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <text key={i} x={left + (i * plot) / 4} y="213" textAnchor="middle">
              {normalized ? `${i * 25}%` : `${((maxTime * i) / 4).toFixed(1)}s`}
            </text>
          ))}
          {reference && (
            <path
              d={path(reference.points, r, reference.duration)}
              fill="none"
              stroke="#35704e"
              strokeWidth="3"
            />
          )}
          {baseline && (
            <path
              d={path(baseline.points, b, baseline.duration)}
              fill="none"
              stroke="#416ba2"
              strokeWidth="2.5"
              strokeDasharray="2 5"
            />
          )}
          {attempt && (
            <path
              d={path(attempt.points, a, attempt.duration)}
              fill="none"
              stroke="#b85d37"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {!!live.length && (
            <path
              d={path(live, l, live.at(-1)?.t || 1)}
              fill="none"
              stroke="#b85d37"
              strokeWidth="3"
            />
          )}
          {(showCursor || cursor > 0) && (
            <line
              className="pitch-playhead"
              aria-label="Playback position"
              x1={
                left +
                Math.min(
                  1,
                  cursor /
                    (normalized
                      ? (cursorDuration ?? reference?.duration ?? 2)
                      : maxTime),
                ) *
                  plot
              }
              x2={
                left +
                Math.min(
                  1,
                  cursor /
                    (normalized
                      ? (cursorDuration ?? reference?.duration ?? 2)
                      : maxTime),
                ) *
                  plot
              }
              y1="25"
              y2="183"
              stroke={cursorColor}
              strokeWidth="2.5"
            />
          )}
        </svg>
        {selection && reference && (
          <div
            className="pitch-section-handles"
            style={{
              width: `${(plot / width) * (reference.duration / selectionDuration) * 100}%`,
              right: "auto",
            }}
          >
            {(["start", "end"] as const).map((edge) => (
              <input
                key={edge}
                type="range"
                aria-label={`Sentence section ${edge}`}
                aria-valuetext={`${selection[edge].toFixed(2)} seconds`}
                min={0}
                max={reference.duration}
                step="0.01"
                value={selection[edge]}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  const gap = Math.min(0.1, reference.duration);
                  selection.onChange(
                    edge === "start"
                      ? Math.min(value, selection.end - gap)
                      : selection.start,
                    edge === "end"
                      ? Math.max(value, selection.start + gap)
                      : selection.end,
                  );
                }}
              />
            ))}
          </div>
        )}
      </div>
      {onSeek && (
        <input
          className="pitch-seek"
          type="range"
          aria-label="Sentence playback position"
          min={0}
          max={
            normalized ? (cursorDuration ?? reference?.duration ?? 2) : maxTime
          }
          step="0.01"
          value={cursor}
          onChange={(event) => onSeek(Number(event.target.value))}
        />
      )}
      {(attempt || live.length > 0) && (
        <p className="pitch-gap-note">
          Gaps mark pauses, unvoiced sounds, or uncertain pitch.
          {!absolute &&
            " Each voice is centered on its own median pitch; st means semitones."}
          {normalized &&
            " Positions show progress through each phrase, before the small timing shifts used for scoring."}
        </p>
      )}
      {!reference && (
        <p className="chart-placeholder">
          Choose a clip to see its pitch contour.
        </p>
      )}
    </div>
  );
}
export default memo(PitchChart);
