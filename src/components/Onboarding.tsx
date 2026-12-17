import { languages, languageName, nativeName } from "../languages";
import { useEffect, useRef, useState } from "react";
import { CatPortrait } from "./FestivalArt";
import { ArrowLeft, ArrowRight, Sprout, Check } from "lucide-react";
import type { LearningLanguage } from "../curriculum";
import type { LearningState } from "../learning";
import type { LearningPath } from "../placement";
import {
  learningStages,
  placementProgress,
  placementQuestion,
} from "../placement";
import { installedPackIds } from "../optionalContent";
import PackManager from "./PackManager";
import "../onboarding.css";

export type Setup = {
  language: LearningLanguage;
  path: LearningPath;
  dailyWords: 3 | 5 | 8;
  speaking: boolean;
  prosody: boolean;
};

export default function Onboarding({
  state,
  initialLanguage,
  saving,
  onComplete,
  onCancel,
}: {
  state: LearningState;
  initialLanguage: LearningLanguage;
  saving: boolean;
  onComplete: (setup: Setup) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState<
    "language" | "level" | "quiz" | "preferences" | "download"
  >("language");
  const [language, setLanguage] = useState(initialLanguage);
  const [stage, setStage] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [quizSeed] = useState(
    () => crypto.getRandomValues(new Uint32Array(1))[0],
  );
  const [placement, setPlacement] = useState<"self" | "quiz">("self");
  const [dailyWords, setDailyWords] = useState<3 | 5 | 8>(
    state.onboarding?.dailyWords ?? 3,
  );
  const [readingSupport, setReadingSupport] = useState(true);
  const [speaking, setSpeaking] = useState(true);
  const [prosody, setProsody] = useState(true);
  const [, refresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const progress = placementProgress(answers);
  const question =
    step === "quiz"
      ? placementQuestion(language, answers, quizSeed)
      : undefined;
  const packId = `${language}-${learningStages[stage][0]}`;
  const installed = installedPackIds.has(packId);
  const locked = saving || submitting;
  useEffect(() => {
    heading.current?.focus();
  }, [step, answers.length]);
  useEffect(() => {
    if (step === "download" && installed) void finish();
  }, [step, installed]);
  function chooseStage(index: number) {
    setStage(index);
    setReadingSupport(index === 0);
    setPlacement("self");
  }
  function answer(correct: boolean) {
    const next = [...answers, correct];
    const result = placementProgress(next);
    setAnswers(next);
    if (result.done) {
      setStage(result.stage);
      setReadingSupport(result.stage === 0);
      setStep("preferences");
    }
  }
  async function finish() {
    if (locked) return;
    setSubmitting(true);
    try {
      await onComplete({
        language,
        dailyWords,
        path: { packId, placement, readingSupport },
        speaking,
        prosody,
      });
    } finally {
      setSubmitting(false);
    }
  }
  const title =
    step === "language"
      ? "Which language do you want to learn?"
      : step === "level"
        ? `${languageName(language)} starting level`
        : step === "quiz"
          ? `${languageName(language)} vocabulary check`
          : step === "preferences"
            ? `${languageName(language)} preferences`
            : `Start with ${learningStages[stage][1]}`;
  return (
    <section
      className="learning-onboarding path-onboarding"
      data-step={step}
      aria-label="Set up your learning path"
    >
      <span className="onboarding-icon" aria-hidden="true">
        {step === "language" ? (
          <CatPortrait language={language} />
        ) : (
          <Sprout size={38} />
        )}
      </span>
      <h1
        ref={heading}
        tabIndex={-1}
        className={
          step === "level" || step === "preferences" || step === "download"
            ? "sr-only"
            : undefined
        }
      >
        {title}
      </h1>
      {step === "language" && (
        <>
          <div className="setup-options language-options">
            {languages.map((id) => (
              <button
                key={id}
                aria-pressed={language === id}
                onClick={() => setLanguage(id)}
              >
                <strong>{languageName(id)}</strong>
                <span lang={id}>{nativeName[id]}</span>
              </button>
            ))}
          </div>
          <button
            className="button primary"
            onClick={() => {
              const path = state.onboarding?.paths?.[language];
              const index = learningStages.findIndex(
                ([id]) => path?.packId === `${language}-${id}`,
              );
              chooseStage(Math.max(0, index));
              if (path) setReadingSupport(path.readingSupport);
              setStep("level");
            }}
          >
            Continue with {languageName(language)} <ArrowRight size={18} />
          </button>
        </>
      )}
      {step === "level" && (
        <>
          <div className="setup-options stage-options">
            {learningStages.map(([id, label], index) => (
              <button
                key={id}
                aria-pressed={stage === index && placement === "self"}
                onClick={() => chooseStage(index)}
              >
                <strong>
                  {
                    [
                      "I’m starting out",
                      "I know a little",
                      "I can discuss everyday topics",
                      "I’m comfortable with longer sentences",
                      "I understand a wide range of topics",
                      "I want a challenge",
                    ][index]
                  }
                </strong>
                <span className="sr-only">{label}</span>
                {stage === index && placement === "self" && <Check size={22} />}
              </button>
            ))}
            <button
              onClick={() => {
                setAnswers([]);
                setPlacement("quiz");
                setStep("quiz");
              }}
            >
              <strong>Not sure — check my vocabulary</strong>
              <span>Up to 30 questions</span>
            </button>
          </div>
          <button
            className="button primary"
            onClick={() => setStep("preferences")}
          >
            Continue
            <span className="sr-only">
              {" "}
              with {learningStages[stage][1]}
            </span>{" "}
            <ArrowRight size={18} />
          </button>
        </>
      )}
      {step === "quiz" && question && (
        <>
          <p>
            {learningStages[progress.stage][1]} · Question{" "}
            {progress.question + 1} of up to 5 at this stage
          </p>
          <p className="learning-muted">
            Choose the meaning. Four correct answers out of five unlock the next
            stage. Two misses stop the check and suggest a starting level.
          </p>
          <div className="placement-word" lang={language}>
            {question.word.text}
            <small>{question.word.reading}</small>
          </div>
          <div className="placement-choices">
            {question.choices.map((choice) => (
              <button
                key={choice}
                className="button secondary"
                onClick={() => answer(choice === question.correct)}
              >
                {choice}
              </button>
            ))}
          </div>
          <button className="learning-link" onClick={() => answer(false)}>
            I don’t know this word
          </button>
          <button
            className="learning-link"
            onClick={() => {
              setPlacement("self");
              setAnswers([]);
              setStep("level");
            }}
          >
            Stop check and choose a starting point
          </button>
        </>
      )}
      {step === "preferences" && (
        <>
          <p role="status">
            {`${placement === "quiz" ? "Suggested starting point" : "Starting point"}: ${learningStages[stage][1]} in ${languageName(language)}.`}
            {placement === "quiz" &&
              ` ${answers.filter(Boolean).length} of ${answers.length} answers correct. You can change this any time.`}
          </p>
          <fieldset>
            <legend>Your daily word goal</legend>
            <div className="goal-options">
              {([3, 5, 8] as const).map((goal) => (
                <button
                  key={goal}
                  aria-pressed={dailyWords === goal}
                  onClick={() => setDailyWords(goal)}
                >
                  {goal} words
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="setup-toggles">
            <legend>Practice preferences</legend>
            <label>
              <input
                type="checkbox"
                checked={readingSupport}
                onChange={(event) => setReadingSupport(event.target.checked)}
              />{" "}
              {language === "fr"
                ? "Show sound guides when revealing sentences"
                : "Show readings when revealing sentences"}
            </label>
            <label>
              <input
                type="checkbox"
                checked={speaking}
                onChange={(event) => setSpeaking(event.target.checked)}
              />{" "}
              Show optional speaking practice
            </label>
            <label>
              <input
                type="checkbox"
                checked={prosody}
                onChange={(event) => setProsody(event.target.checked)}
              />{" "}
              {language === "fr"
                ? "Show pronunciation tips and pitch during playback"
                : "Show pitch / tone during playback"}
            </label>
          </fieldset>
          <button
            className="button primary"
            disabled={locked}
            onClick={() => setStep("download")}
          >
            Continue to your starting pack <ArrowRight size={18} />
          </button>
        </>
      )}
      {step === "download" && (
        <>
          <p className="learning-muted">
            {stage === 0
              ? "Beginner 1 starts with the bundled words, then continues with this pack."
              : "Download this pack to study at your chosen level. You can also install it later."}
          </p>
          <PackManager
            key={packId}
            language={language}
            state={state}
            disabled={locked}
            onlyPackId={packId}
            onInstalled={() => refresh((value) => value + 1)}
          />
          {installed && (
            <button
              className="button primary"
              disabled={locked}
              onClick={() => void finish()}
            >
              {locked
                ? "Saving…"
                : state.onboarding
                  ? "Save learning path"
                  : "Start learning"}
              <ArrowRight size={18} />
            </button>
          )}
          {!installed && (
            <button
              className="button secondary"
              disabled={locked}
              onClick={() => void finish()}
            >
              {stage === 0 ? "Use bundled starter for now" : "Download later"}
            </button>
          )}
        </>
      )}
      {step !== "language" && step !== "quiz" && (
        <button
          className="learning-link"
          disabled={locked}
          onClick={() =>
            setStep(
              step === "level"
                ? "language"
                : step === "preferences"
                  ? "level"
                  : "preferences",
            )
          }
        >
          <ArrowLeft size={16} /> Back
        </button>
      )}
      {onCancel && (
        <button className="learning-link" disabled={locked} onClick={onCancel}>
          Cancel setup
        </button>
      )}
    </section>
  );
}
