import { ArrowRight, Ear, ShieldCheck } from "lucide-react";
import type { Clip } from "../storage";
import { isNative } from "../native";
export default function Guide({
  nativeClips,
  onClose,
}: {
  nativeClips: Clip[];
  onClose: () => void;
}) {
  return (
    <>
      <span className="modal-illustration">
        <Ear size={28} />
      </span>
      <div className="eyebrow">A SMALL GUIDE</div>
      <h2 id="modal-title">Listen. Echo. Notice.</h2>
      <p>
        Shadowing is a listening practice. Start with one short phrase and make
        its rhythm familiar.
      </p>
      <ol className="guide-steps">
        <li>
          <strong>Listen a few times.</strong>
          <p>
            Use slow playback to notice the melody, then return to 1× before
            matching the pace.
          </p>
        </li>
        <li>
          <strong>Record the same phrase.</strong>
          <p>
            Use headphones and a quiet room. Follow the speaker’s pace and pitch
            movement.
          </p>
        </li>
        <li>
          <strong>Compare, then repeat.</strong>
          <p>
            Green is the original; orange is your voice. Gaps represent unvoiced
            speech or uncertain pitch. Relative pitch centers each voice on its
            median; Absolute Hz shows the actual frequency.
          </p>
        </li>
      </ol>
      <div className="guide-note">
        <strong>A useful mirror, not an exam.</strong>
        <p>
          The estimate compares pitch shape and duration using local signal
          processing. It cannot tell whether you said the correct words or
          assess pronunciation. Short, clean speech works best; music and
          overlapping voices can distort the graph.
        </p>
        <p>
          Japanese practice focuses on pitch accent and intonation. Mandarin
          practice focuses on lexical tones and intonation. Listen to the actual
          speaker: accents and context vary.
        </p>
      </div>
      <h3 className="credits-heading">Make room for a daily practice</h3>
      <p>
        {isNative
          ? "Hibiki is installed on your phone. Lessons and pitch analysis work offline. Export a backup before uninstalling or clearing app data."
          : "On iPhone, open this app in Safari and choose Share → Add to Home Screen. On Android or desktop, choose Install app from your browser’s menu."}
      </p>
      <h3 className="credits-heading">Audio credits</h3>
      {nativeClips.map((c) => (
        <div className="credit" key={c.id}>
          <strong>{c.text}</strong>
          <p>
            {c.author} ·{" "}
            <a href={c.source} target="_blank" rel="noreferrer">
              Original recording
            </a>{" "}
            ·{" "}
            <a href={c.licenseUrl} target="_blank" rel="noreferrer">
              {c.license}
            </a>
          </p>
          {c.sources?.map((source) => (
            <p key={source.url}>
              {source.author} ·{" "}
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.text}
              </a>
            </p>
          ))}
          {c.textLicense && (
            <p>
              Text: {c.textAuthor} |{" "}
              <a href={c.textLicenseUrl} target="_blank" rel="noreferrer">
                {c.textLicense}
              </a>
            </p>
          )}
          <small>
            {c.note ||
              "Human recording. Playback and pitch analysis run locally."}
          </small>
        </div>
      ))}
      <p className="privacy-note">
        <ShieldCheck size={16} /> Your recordings, uploads, and progress stay in
        this device. They do not sync across devices.
      </p>
      <button
        className="button primary full-width"
        onClick={() => {
          onClose();
        }}
      >
        Let’s practice <ArrowRight size={16} />
      </button>
    </>
  );
}
