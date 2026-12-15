import { ArrowRight, Ear, ShieldCheck } from "lucide-react";
import type { Clip } from "../storage";
import { isNative } from "../native";
export default function Guide({
  nativeClips,
  onClose,
  onTour,
  hasCard,
}: {
  onTour: () => void;
  hasCard: boolean;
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
      <button className="button secondary" onClick={onTour}>
        {hasCard ? "Replay card tour" : "Show tour on my next card"}
      </button>
      <p>
        Shadowing is a listening practice. Start with one short phrase and make
        its rhythm familiar.
      </p>
      <ol className="guide-steps">
        <li>
          <strong>Listen a few times.</strong>
          <p>
            On a word card, follow the coral dot along the blue pitch line. Slow
            the audio down, then return to 1× to match the pace.
          </p>
        </li>
        <li>
          <strong>Record the same phrase.</strong>
          <p>
            Choose Try speaking to practice with your microphone. Use headphones
            and a quiet room.
          </p>
        </li>
        <li>
          <strong>Compare, then repeat.</strong>
          <p>
            In the comparison, green shows the original and orange shows your
            voice. Gaps represent unvoiced speech or uncertain pitch. Relative
            pitch centers each voice on its median. Absolute Hz shows the actual
            frequency.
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
          Scoring centers each voice on its own median pitch and allows small
          local timing shifts. It aligns acoustic contours without identifying
          syllables. Missing pitch is excluded from pitch accuracy; too little
          shared pitch produces no score. The first and last part of the phrase
          have less influence. Pace compares the trimmed recording durations.
        </p>
        <p>
          Japanese practice focuses on pitch accent and intonation. Mandarin
          practice focuses on lexical tones and intonation. In French, listen
          for sounds that link across words and the rhythm of the whole phrase.
          French sound guides use familiar English sounds. In <i>bohn-zhoor</i>
          (bonjour), the dash separates beats and “zh” sounds like the s in
          “measure”. Let the first vowel resonate through your nose without a
          hard n. For “ü”, say “ee” with rounded lips. Listen to the recording
          for the exact sound.
        </p>
      </div>
      <h3 className="credits-heading">Make room for a daily practice</h3>
      <p>
        {isNative
          ? "Hibiki is installed on your phone. Lessons and pitch analysis work offline. Export a backup before uninstalling or clearing app data."
          : "On iPhone, open this app in Safari and choose Share → Add to Home Screen. On Android or desktop, choose Install app from your browser’s menu."}
      </p>
      <h3 className="credits-heading">Vocabulary sources</h3>
      <p>
        The 100 additional words each for Japanese and Mandarin are selected by
        subtitle frequency and availability of licensed native sentence audio.
        Ranks describe the OpenSubtitles 2018 corpus, rather than a universal
        top-word list. Each sentence example appears on one word card. Every
        bundled card has a distinct human recording.
      </p>
      <p>
        <a
          href="https://github.com/hermitdave/FrequencyWords"
          target="_blank"
          rel="noreferrer"
        >
          FrequencyWords / OpenSubtitles
        </a>{" "}
        · CC BY-SA 4.0. Japanese dictionary extracts are the property of the
        Electronic Dictionary Research and Development Group, used under{" "}
        <a
          href="https://www.edrdg.org/edrdg/licence.html"
          target="_blank"
          rel="noreferrer"
        >
          EDRDG’s CC BY-SA 4.0 licence
        </a>
        . Mandarin dictionary extracts:{" "}
        <a
          href="https://cc-cedict.org/editor/editor.php?handler=Download"
          target="_blank"
          rel="noreferrer"
        >
          CC-CEDICT
        </a>{" "}
        · CC BY-SA 4.0.
      </p>
      <p>
        Sentence pairs:{" "}
        <a
          href="https://www.manythings.org/anki/"
          target="_blank"
          rel="noreferrer"
        >
          ManyThings / Tatoeba
        </a>{" "}
        · CC BY 2.0 FR, with individual authors below. Tatoeba recordings marked
        CC BY-NC 4.0 require noncommercial use. Follow the speaker for
        pronunciation. Verified Japanese accent diagrams are shown only where
        available.
      </p>
      <p>
        Additional Mandarin examples are complete human recordings from{" "}
        <a href="https://www.openslr.org/93/" target="_blank" rel="noreferrer">
          AISHELL-3
        </a>{" "}
        under Apache 2.0. Additional Japanese examples come from{" "}
        <a
          href="https://sites.google.com/site/shinnosuketakamichi/publication/jsut"
          target="_blank"
          rel="noreferrer"
        >
          JSUT
        </a>{" "}
        under its personal-use / noncommercial research audio terms; its text
        has separate CC terms. English meanings for these corpus examples are
        translated by Hibiki. Individual credits and terms appear below.
      </p>
      <p>
        French recordings come from Lingua Libre, the Shtooka Project and
        Tatoeba. Each keeps its own license. Some recordings allow only
        noncommercial use. Hibiki wrote the word meanings and sound guides.
        Sentence and translation credits appear with the recordings.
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
