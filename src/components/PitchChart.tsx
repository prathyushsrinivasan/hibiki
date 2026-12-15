import { memo, useId, useMemo, useRef, useState } from "react";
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
  explain?: boolean;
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
  explain = true,
  selection,
}: Props) {
  const gesture = useRef<{
    id: number;
    x: number;
    y: number;
    horizontal: boolean;
  } | null>(null);
  const rangeDragging = useRef(false);
  const [preview, setPreview] = useState<number | null>(null);
  const rangeValue = useRef(0);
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
  const seekDuration = normalized
    ? (cursorDuration ?? reference?.duration ?? 2)
    : maxTime;
  const highlight = useId();
  const time = preview ?? cursor;
  const position = Math.min(1, time / seekDuration);
  const playhead = left + position * plot;
  // Interpolate only between voiced frames. During a gap the marker
  // follows the time axis instead of implying a pitch measurement.
  const next =
    showCursor && reference
      ? reference.points.findIndex((point) => point.t >= time)
      : -1;
  let pitchY = 179;
  if (reference && next > 0) {
    const before = r[next - 1],
      after = r[next];
    if (before != null && after != null) {
      const start = reference.points[next - 1].t;
      const fraction = (time - start) / (reference.points[next].t - start || 1);
      pitchY =
        175 - ((before + fraction * (after - before) - lo) / (hi - lo)) * 140;
    }
  }
  function pointerTime(node: SVGSVGElement, clientX: number) {
    const rect = node.getBoundingClientRect();
    return (
      Math.max(
        0,
        Math.min(
          1,
          (((clientX - rect.left) / rect.width) * width - left) / plot,
        ),
      ) * seekDuration
    );
  }
  function cancelSeek() {
    gesture.current = null;
    rangeDragging.current = false;
    setPreview(null);
  }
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
            <i className="pitch-key" style={{ borderColor: cursorColor }} />
            Playback position
          </span>
        )}
      </div>
      <div className="pitch-plot">
        <svg
          viewBox={`0 0 ${width} 225`}
          role="img"
          aria-label={`Pitch ${normalized ? "at normalized phrase positions" : "over elapsed time"}. ${showCursor ? "Blue" : "Green"}: ${referenceLabel}. Orange: your voice. Dotted blue: past attempt. Gaps indicate unvoiced or undetected pitch.`}
          style={
            onSeek ? { touchAction: "pan-y", cursor: "pointer" } : undefined
          }
          onPointerMove={(e) => {
            const pending = gesture.current;
            if (!onSeek || !pending || pending.id !== e.pointerId) return;
            const dx = Math.abs(e.clientX - pending.x);
            const dy = Math.abs(e.clientY - pending.y);
            if (!pending.horizontal && dy > 8 && dy > dx) {
              cancelSeek();
              return;
            }
            if (!pending.horizontal && dx > 8 && dx > dy) {
              pending.horizontal = true;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            if (pending.horizontal)
              setPreview(pointerTime(e.currentTarget, e.clientX));
          }}
          onPointerDown={
            onSeek
              ? (e) => {
                  if (e.button !== 0) return;
                  gesture.current = {
                    id: e.pointerId,
                    x: e.clientX,
                    y: e.clientY,
                    horizontal: false,
                  };
                }
              : undefined
          }
          onPointerUp={(e) => {
            if (gesture.current?.id !== e.pointerId) return;
            const time = pointerTime(e.currentTarget, e.clientX);
            cancelSeek();
            onSeek?.(time);
          }}
          onPointerCancel={cancelSeek}
          onLostPointerCapture={cancelSeek}
          onPointerLeave={() => {
            if (!gesture.current?.horizontal) cancelSeek();
          }}
        >
          {showCursor && (
            <defs>
              <linearGradient
                id={highlight}
                gradientUnits="userSpaceOnUse"
                x1={left}
                x2={right}
              >
                <stop
                  offset={Math.max(0, position - 0.18)}
                  stopColor="#143eff"
                />
                <stop
                  offset={Math.max(0, position - 0.08)}
                  stopColor={cursorColor}
                />
                <stop offset={position} stopColor={cursorColor} />
                <stop offset={position} stopColor="#143eff" />
              </linearGradient>
            </defs>
          )}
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
              stroke={showCursor ? `url(#${highlight})` : "#35704e"}
              strokeWidth={showCursor ? 8 : 3}
              strokeLinecap="round"
              strokeLinejoin="round"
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
          {showCursor ? (
            <circle
              className="pitch-playhead"
              aria-label="Playback position"
              cx={playhead}
              cy={pitchY}
              r={12}
              fill={cursorColor}
              stroke="white"
              strokeWidth={3}
            />
          ) : (
            (cursor > 0 || preview !== null) && (
              <line
                className="pitch-playhead"
                aria-label="Playback position"
                x1={playhead}
                x2={playhead}
                y1="25"
                y2="183"
                stroke={cursorColor}
                strokeWidth="2.5"
              />
            )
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
          value={preview ?? cursor}
          onPointerDown={() => {
            rangeDragging.current = true;
            rangeValue.current = cursor;
          }}
          onPointerUp={() => {
            if (!rangeDragging.current) return;
            const time = rangeValue.current;
            cancelSeek();
            onSeek(time);
          }}
          onPointerCancel={cancelSeek}
          onLostPointerCapture={cancelSeek}
          onChange={(event) => {
            const time = Number(event.target.value);
            if (rangeDragging.current) {
              rangeValue.current = time;
              setPreview(time);
            } else onSeek(time);
          }}
        />
      )}
      {explain && (attempt || live.length > 0) && (
        <details className="pitch-explanation">
          <summary>About this chart</summary>
          <p className="pitch-gap-note">
            Gaps mark pauses, unvoiced sounds, or uncertain pitch.
            {!absolute &&
              " Each voice is centered on its own median pitch; st means semitones."}
            {normalized &&
              " Positions show progress through each phrase, before the small timing shifts used for scoring."}
          </p>
        </details>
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
