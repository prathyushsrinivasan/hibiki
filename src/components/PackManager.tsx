import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Download,
  Trash2,
  Upload,
} from "lucide-react";
import {
  optionalPacks,
  installedPackIds,
  packBaseUrl,
  themeBaseUrl,
  packEdition,
} from "../optionalContent";
import type { OptionalPack } from "../optionalContent";
import {
  installedPackVersion,
  installedPackFormat,
  installPack,
  removePack,
} from "../packStore";
import { supportsPackAAC } from "../packAudioSupport";
import { downloadPack } from "../packArchive";
import { storageMessage } from "../storage";
import { wordById, type LearningLanguage } from "../curriculum";
import type { LearningState } from "../learning";
import TrendNotes from "./TrendNotes";
import "../packs.css";

const size = (bytes: number) => `${(bytes / 1048576).toFixed(2)} MB`;
export default function PackManager({
  language,
  state,
  disabled,
  onlyPackId,
  onInstalled,
  onStudy,
}: {
  language: LearningLanguage;
  state: LearningState;
  disabled: boolean;
  onlyPackId?: string;
  onInstalled?: () => void;
  onStudy?: (id: string) => void;
}) {
  const [operation, setOperation] = useState("");
  const [received, setReceived] = useState(0);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [removing, setRemoving] = useState("");
  const [preview, setPreview] = useState("");
  const [aac, setAAC] = useState<boolean | null>(null);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    void supportsPackAAC().then((supported) => {
      if (mounted.current) setAAC(supported);
    });
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);
  const used = new Set(
    [state.active, ...Object.values(state.paused ?? {})].flatMap(
      (session) =>
        session?.steps
          .slice(session.index)
          .map((step) => wordById.get(step.targetId)?.packId) ?? [],
    ),
  );
  async function install(pack: OptionalPack, file?: File) {
    if (controller.current) return;
    const abort = new AbortController();
    controller.current = abort;
    setOperation(pack.id);
    setReceived(0);
    setError("");
    setStatus("");
    const timeout = setTimeout(
      () => abort.abort(new Error("Download timed out. Please retry.")),
      120000,
    );
    try {
      pack = file
        ? packEdition(pack, file.size === pack.compatibility?.bytes)
        : packEdition(pack, aac === false);
      if (file && aac === false && pack.files[0].type !== "audio/wav")
        throw new Error(
          "This browser needs the WAV edition. Choose the matching -wav.hibikipack file or use Download.",
        );
      if (file && file.size !== pack.bytes)
        throw new Error(
          "Choose the matching .hibikipack file for this pack and app version.",
        );
      const bytes = file
        ? await file.arrayBuffer()
        : await downloadPack(
            pack,
            import.meta.env.VITE_PACK_BASE_URL ||
              (pack.level === "theme" ? themeBaseUrl : packBaseUrl),
            abort.signal,
            setReceived,
          );
      abort.signal.throwIfAborted();
      clearTimeout(timeout);
      setCommitting(true);
      await installPack(pack, bytes, abort.signal);
      if (mounted.current) onInstalled?.();
      if (mounted.current)
        setStatus(
          onlyPackId
            ? `${pack.title} is available offline. Continue when you’re ready.`
            : `${pack.title} is available offline. Choose Study set to begin.`,
        );
    } catch (error) {
      if (mounted.current) {
        if (
          abort.signal.aborted &&
          !(
            abort.signal.reason instanceof Error &&
            abort.signal.reason.name !== "AbortError"
          )
        )
          setStatus(
            "Download cancelled. Your installed packs and reviews are unchanged.",
          );
        else
          setError(
            error instanceof DOMException &&
              ["QuotaExceededError", "UnknownError"].includes(error.name)
              ? storageMessage(error)
              : error instanceof Error
                ? error.message
                : "The pack could not be installed. Please retry.",
          );
      }
    } finally {
      clearTimeout(timeout);
      controller.current = null;
      if (mounted.current) {
        setOperation("");
        setCommitting(false);
      }
    }
  }
  async function remove(pack: OptionalPack) {
    if (controller.current) return;
    setOperation(pack.id);
    setCommitting(true);
    setError("");
    try {
      await removePack(pack);
      setRemoving("");
      setStatus(`${pack.title} removed. Your reviews and recordings are kept.`);
    } catch (error) {
      setError(storageMessage(error));
    } finally {
      if (mounted.current) {
        setOperation("");
        setCommitting(false);
      }
    }
  }
  const Container = onlyPackId ? "section" : "details";
  return (
    <Container
      className="pack-manager"
      {...(onlyPackId
        ? { "aria-label": "Your starting pack" }
        : { open: true })}
    >
      {!onlyPackId && <summary>Optional vocabulary packs</summary>}
      {!onlyPackId && (
        <>
          <p>
            Download the levels you want. Each pack works offline after
            installation. Intermediate and advanced packs include longer
            complete examples.
          </p>
          <p className="learning-muted">
            Preview content: human recordings and sources are verified; native
            listening and editorial review is still pending.
          </p>
        </>
      )}
      {aac === null && <p role="status">Checking audio compatibility…</p>}
      {!onlyPackId && aac === false && (
        <p className="learning-muted">
          This browser uses the larger WAV edition for compatible playback. For
          file installation, choose a file ending in -wav.hibikipack.
        </p>
      )}
      {error && (
        <p role="alert" className="pack-error">
          {error} Your existing pack stays available if an update fails.
        </p>
      )}
      {status && <p role="status">{status}</p>}
      <div className="pack-grid">
        {optionalPacks
          .filter(
            (pack) =>
              pack.language === language &&
              (!onlyPackId || pack.id === onlyPackId),
          )
          .map((pack) => {
            const installed = installedPackIds.has(pack.id);
            const edition = packEdition(pack, aac === false);
            const updating =
              installed &&
              (installedPackVersion(pack.id) !== pack.version ||
                (aac === false &&
                  installedPackFormat(pack.id) !== "audio/wav"));
            const locked = disabled || !!operation || aac === null;
            return (
              <article
                className={
                  pack.level === "theme" ? "pack-card theme-pack" : "pack-card"
                }
                key={pack.id}
                aria-label={`${pack.title} pack`}
              >
                {pack.level === "theme" && (
                  <span className="theme-label">Japanese collection</span>
                )}
                <h3>
                  {onStudy ? (
                    <button
                      className="set-title"
                      disabled={disabled || !!operation}
                      aria-expanded={
                        installed ? undefined : preview === pack.id
                      }
                      onClick={() =>
                        installed
                          ? onStudy(pack.id)
                          : setPreview(preview === pack.id ? "" : pack.id)
                      }
                    >
                      {pack.title}{" "}
                      {installed ? (
                        <ArrowRight size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </button>
                  ) : (
                    pack.title
                  )}
                </h3>
                {!installed && preview === pack.id && (
                  <div className="pack-preview">
                    <p lang={language}>
                      {pack.entries
                        .slice(0, 5)
                        .map(({ word }) => word.text)
                        .join(" · ")}
                    </p>
                    <p>Download this pack to study with audio.</p>
                  </div>
                )}
                <p>
                  {onlyPackId && onInstalled
                    ? "Optional download"
                    : onlyPackId
                      ? "Download to study this level"
                      : pack.level === "theme"
                        ? `${pack.wordCount} phrases with sentence audio`
                        : `${pack.wordCount} words`}{" "}
                  · {size(edition.bytes)}
                </p>
                {!onlyPackId && (
                  <p className="learning-muted">
                    {pack.description ??
                      `Separate word audio and complete sentences, up to ${Math.ceil(pack.longestSentence)} seconds.`}
                  </p>
                )}
                {pack.level === "theme" && (
                  <p lang="ja" className="theme-sample">
                    {pack.entries[0].clip.text}
                  </p>
                )}
                {pack.id === "ja-gen-z" && <TrendNotes />}
                {installed && (
                  <strong className="pack-installed">
                    Available offline{updating ? " · Update available" : ""}
                  </strong>
                )}
                {installed && onStudy && (
                  <button
                    className="button primary"
                    aria-label={`Study set ${pack.title}`}
                    disabled={disabled || !!operation}
                    onClick={() => onStudy(pack.id)}
                  >
                    Study set <ArrowRight size={18} />
                  </button>
                )}
                {(!installed || updating) && (
                  <button
                    className={`button ${onlyPackId ? "primary" : "secondary"}`}
                    disabled={locked}
                    onClick={() => void install(pack)}
                  >
                    <Download size={16} /> {updating ? "Update" : "Download"}{" "}
                    {pack.title}
                  </button>
                )}
                {operation === pack.id && (
                  <div className="pack-progress">
                    <progress
                      aria-label={`Downloading ${pack.title}`}
                      value={received}
                      max={edition.bytes}
                    />
                    <span role="status">
                      {committing
                        ? "Verifying and saving…"
                        : `${Math.round((received / edition.bytes) * 100)}%`}
                    </span>
                    {!committing && (
                      <button
                        className="button secondary"
                        onClick={() => controller.current?.abort()}
                      >
                        Cancel download
                      </button>
                    )}
                  </div>
                )}
                {(!installed || updating) && (
                  <details>
                    <summary>
                      <Upload size={14} />{" "}
                      {onlyPackId
                        ? "Pack details"
                        : installed
                          ? "Update from file"
                          : "Install from file"}
                    </summary>
                    {onlyPackId && (
                      <>
                        <p>
                          {pack.wordCount} words with word and sentence audio.
                          Works offline after download.
                          {onInstalled &&
                            " You can skip this step and download later in Words."}
                        </p>
                        <p className="learning-muted">
                          Preview content; native listening and editorial review
                          is pending. Some recordings are for noncommercial use.
                          Credits are on each card.
                        </p>
                        {aac === false && (
                          <p>
                            This browser uses the larger WAV edition. For file
                            installation, choose -wav.hibikipack.
                          </p>
                        )}
                      </>
                    )}
                    <label className="pack-file">
                      Choose {pack.title} pack
                      <input
                        aria-label={`${installed ? "Update" : "Install"} ${pack.title} from file`}
                        type="file"
                        accept=".hibikipack,application/octet-stream"
                        disabled={locked}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) void install(pack, file);
                        }}
                      />
                    </label>
                  </details>
                )}
                {installed &&
                  (removing === pack.id ? (
                    <div className="pack-remove">
                      <p>
                        Remove downloaded audio? Reviews and your recordings
                        will stay.
                      </p>
                      <button
                        className="button secondary"
                        disabled={locked || used.has(pack.id)}
                        onClick={() => void remove(pack)}
                      >
                        Confirm removal of {pack.title}
                      </button>
                      <button
                        className="button secondary"
                        disabled={locked}
                        onClick={() => setRemoving("")}
                      >
                        Keep pack
                      </button>
                    </div>
                  ) : (
                    <button
                      className="learning-link"
                      disabled={locked || used.has(pack.id)}
                      onClick={() => setRemoving(pack.id)}
                    >
                      <Trash2 size={15} /> Remove {pack.title}
                    </button>
                  ))}
                {installed && used.has(pack.id) && (
                  <small>
                    End the paused session using this pack before removing it.
                  </small>
                )}
              </article>
            );
          })}
      </div>
      {!onlyPackId && (
        <p className="learning-muted">
          Removing a pack keeps recall history and personal recordings.
          Reinstall it to continue. Some recordings are for noncommercial use;
          recording credits are on each card.
        </p>
      )}
    </Container>
  );
}
