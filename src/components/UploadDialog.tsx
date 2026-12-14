import {
  languageName,
  languages,
  type LearningLanguage,
} from "../languages.ts";
import { LoaderCircle, Play, Plus, Upload } from "lucide-react";
import { encodeWav } from "../audio";
import type { Clip } from "../storage";
import type { PlaybackOptions } from "../usePlayback";
import TrimWaveform from "./TrimWaveform";
const fmt = (n: number) => `${n.toFixed(1)}s`;
type Props = {
  editing: Clip | null;
  file: File | null;
  uploadBusy: boolean;
  uploadBuffer: AudioBuffer | null;
  uploadError: string;
  uploadTitle: string;
  uploadReading: string;
  uploadMeaning: string;
  uploadTags: string;
  uploadDifficulty: NonNullable<Clip["difficulty"]>;
  trimStart: number;
  trimEnd: number;
  language: LearningLanguage;
  openFile: (file: File | undefined) => Promise<void>;
  saveUpload: () => Promise<void>;
  changeLanguage: (v: LearningLanguage) => void;
  setUploadTitle: (v: string) => void;
  setUploadReading: (v: string) => void;
  setUploadMeaning: (v: string) => void;
  setUploadTags: (v: string) => void;
  setUploadDifficulty: (v: NonNullable<Clip["difficulty"]>) => void;
  setTrimStart: (v: number) => void;
  setTrimEnd: (v: number) => void;
  playBlob: (
    blob: Blob | Promise<Blob>,
    name: string,
    options?: PlaybackOptions,
  ) => Promise<void>;
};
export default function UploadDialog({
  editing,
  file,
  uploadBusy,
  uploadBuffer,
  uploadError,
  uploadTitle,
  uploadReading,
  uploadMeaning,
  uploadTags,
  uploadDifficulty,
  trimStart,
  trimEnd,
  language,
  openFile,
  saveUpload,
  changeLanguage,
  setUploadTitle,
  setUploadReading,
  setUploadMeaning,
  setUploadTags,
  setUploadDifficulty,
  setTrimStart,
  setTrimEnd,
  playBlob,
}: Props) {
  return (
    <>
      <span className="modal-illustration">
        <Upload size={27} />
      </span>
      <div className="eyebrow">BUILD YOUR LISTENING COLLECTION</div>
      <h2 id="modal-title">
        {editing ? "Make this clip your own." : "Bring your own sounds."}
      </h2>
      <p>
        Choose a clear voice recording, then take a small piece to practice. No
        upload to a server is needed.
      </p>
      <label
        className="file-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!uploadBusy) void openFile(e.dataTransfer.files[0]);
        }}
      >
        <Upload size={24} />
        <strong>{file?.name || "Choose an audio file"}</strong>
        <span>MP3, M4A, WAV, OGG, WebM · up to 40 MB</span>
        <input
          type="file"
          disabled={uploadBusy}
          accept="audio/*,.m4a,.webm"
          onChange={(e) => void openFile(e.target.files?.[0])}
        />
      </label>
      {uploadBusy && !uploadBuffer && (
        <p className="processing">
          <LoaderCircle size={16} className="spin" /> Opening your audio…
        </p>
      )}
      {uploadBuffer && (
        <>
          <TrimWaveform
            buffer={uploadBuffer}
            start={trimStart}
            end={trimEnd}
            onStart={setTrimStart}
            onEnd={setTrimEnd}
          />
          <div className="trim-fields">
            <label>
              Start (seconds)
              <input
                type="number"
                min="0"
                max={uploadBuffer.duration}
                step="0.1"
                value={trimStart}
                onChange={(e) => setTrimStart(Number(e.target.value))}
              />
            </label>
            <label>
              End (seconds)
              <input
                type="number"
                min="0.3"
                max={uploadBuffer.duration}
                step="0.1"
                value={trimEnd}
                onChange={(e) => setTrimEnd(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="trim-preview">
            <span>
              Source: {fmt(uploadBuffer.duration)} · selection:{" "}
              {fmt(trimEnd - trimStart)}
            </span>
            <button
              disabled={
                uploadBusy ||
                trimEnd - trimStart < 0.3 ||
                trimStart < 0 ||
                trimEnd > uploadBuffer.duration ||
                trimEnd - trimStart > 30
              }
              onClick={() => {
                void playBlob(
                  encodeWav(
                    uploadBuffer,
                    Math.max(0, trimStart),
                    Math.min(uploadBuffer.duration, trimEnd),
                  ),
                  "trim preview",
                );
              }}
            >
              <Play size={14} /> Preview selection
            </button>
          </div>
        </>
      )}
      <label className="form-field">
        Language
        <select
          value={language}
          disabled={uploadBusy}
          onChange={(e) => changeLanguage(e.target.value as LearningLanguage)}
        >
          {languages.map((id) => (
            <option key={id} value={id}>
              {id === "zh" ? "Mandarin Chinese" : languageName(id)}
            </option>
          ))}
        </select>
      </label>
      <div className="trim-fields">
        <label>
          Tags
          <input
            value={uploadTags}
            onChange={(e) => setUploadTags(e.target.value)}
            placeholder="conversation, travel"
          />
        </label>
        <label>
          Difficulty
          <select
            aria-label="Difficulty"
            value={uploadDifficulty}
            onChange={(e) =>
              setUploadDifficulty(
                e.target.value as NonNullable<Clip["difficulty"]>,
              )
            }
          >
            {["Beginner", "Intermediate", "Advanced"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      {editing && (
        <p>
          Changing the trim creates a new passage and keeps the original clip
          and its history.
        </p>
      )}
      <label className="form-field">
        Phrase or title <span>optional</span>
        <input
          placeholder={
            language === "ja"
              ? "e.g. おはようございます"
              : language === "fr"
                ? "e.g. Bonjour"
                : "e.g. 早上好"
          }
          value={uploadTitle}
          onChange={(e) => setUploadTitle(e.target.value)}
        />
      </label>
      <div className="trim-fields">
        <label>
          Reading <span>optional</span>
          <input
            placeholder={
              language === "fr"
                ? "Pronunciation or IPA"
                : "Romanization or pinyin"
            }
            value={uploadReading}
            onChange={(e) => setUploadReading(e.target.value)}
          />
        </label>
        <label>
          Translation <span>optional</span>
          <input
            placeholder="What does it mean?"
            value={uploadMeaning}
            onChange={(e) => setUploadMeaning(e.target.value)}
          />
        </label>
      </div>
      {uploadError && (
        <div className="error-banner" role="alert">
          {uploadError}
        </div>
      )}
      <button
        className="button primary full-width"
        disabled={!uploadBuffer || uploadBusy}
        onClick={() => void saveUpload()}
      >
        {uploadBusy ? (
          <LoaderCircle className="spin" size={17} />
        ) : (
          <Plus size={17} />
        )}{" "}
        {editing
          ? trimStart === 0 &&
            uploadBuffer &&
            Math.abs(trimEnd - uploadBuffer.duration) < 0.001
            ? "Save clip changes"
            : "Save as a new passage"
          : "Add to my library"}
      </button>
      <small className="modal-footnote">
        Pick a 0.3–30 second passage. Use audio you have permission to use.
      </small>
    </>
  );
}
