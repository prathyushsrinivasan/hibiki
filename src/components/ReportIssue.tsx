import { Check, Flag } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { IssueCategory, IssueContext, IssueReport } from "../feedback";
import { issueCategories, reportText } from "../feedback";
import {
  feedbackEndpoint,
  readDraft,
  removeDraft,
  saveDraft,
  submitIssue,
} from "../feedbackClient";

export default function ReportIssue({
  context,
  onBusyChange,
}: {
  context: IssueContext;
  onBusyChange: (busy: boolean) => void;
}) {
  const [report, setReport] = useState<IssueReport>(() => readDraft(context));
  const [durable, setDurable] = useState(true);
  const [online, setOnline] = useState(navigator.onLine);
  const [sending, setSending] = useState(false);
  const [number, setNumber] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const pending = useRef(false);
  const fieldId = useId();
  useEffect(() => {
    setDurable(saveDraft(report));
  }, []);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  function update(patch: Partial<IssueReport>) {
    const next = { ...report, ...patch };
    setReport(next);
    setDurable(saveDraft(next));
    setError("");
    setCopied("");
  }
  async function send() {
    if (pending.current) return;
    pending.current = true;
    setSending(true);
    onBusyChange(true);
    setError("");
    try {
      const created = await submitIssue(report);
      removeDraft(report);
      setNumber(created);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Couldn't send the report. Your draft is kept.",
      );
    } finally {
      pending.current = false;
      setSending(false);
      onBusyChange(false);
    }
  }
  return (
    <section className="issue-report">
      <span className="modal-illustration">
        <Flag size={26} />
      </span>
      <h2 id="modal-title">Report an issue</h2>
      {number ? (
        <p role="status" className="issue-success">
          <Check size={20} /> Issue #{number} submitted. Thank you for helping
          improve Hibiki.
        </p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <p className="issue-target">
            {report.context.word
              ? `Card: ${report.context.word.text}`
              : report.context.sentence
                ? `Audio: ${report.context.sentence.text}`
                : `Page: ${report.context.page}`}
          </p>
          <div className="form-field">
            <label htmlFor={`${fieldId}-category`}>
              What is the issue about?
            </label>
            <select
              id={`${fieldId}-category`}
              value={report.category}
              disabled={sending}
              onChange={(event) =>
                update({ category: event.target.value as IssueCategory })
              }
            >
              {Object.entries(issueCategories).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor={`${fieldId}-description`}>Describe the issue</label>
            <textarea
              id={`${fieldId}-description`}
              required
              minLength={1}
              maxLength={4000}
              rows={5}
              disabled={sending}
              value={report.description}
              placeholder="Tell us what seems wrong and what you expected."
              onChange={(event) => update({ description: event.target.value })}
            />
          </div>
          <p className="issue-privacy">
            No account or email needed. This sends your message and the details
            below to the Hibiki maintainer in GitHub. Recordings and learning
            history are not attached. Please leave out personal information.
          </p>
          <details className="issue-details">
            <summary>Review included details</summary>
            <pre>{JSON.stringify(report.context, null, 2)}</pre>
          </details>
          <p role="status" className="issue-note">
            {!durable
              ? "Device storage is unavailable. Keep this page open or copy the report before leaving."
              : !online
                ? "You're offline. Your draft is saved on this device. Connect and select Submit issue when ready."
                : !feedbackEndpoint
                  ? "Issue delivery hasn't been connected yet. You can keep this draft or copy the report."
                  : "Your draft stays on this device until you submit it."}
          </p>
          {error && (
            <p role="alert" className="issue-error">
              {error}
            </p>
          )}
          <div className="issue-actions">
            <button
              className="button primary"
              type="submit"
              disabled={
                sending ||
                !online ||
                !feedbackEndpoint ||
                !report.description.trim()
              }
            >
              {sending ? "Submitting issue…" : "Submit issue"}
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={sending}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(reportText(report));
                  setCopied("Report copied.");
                } catch {
                  setCopied(
                    "Copy is unavailable. Open Copy report manually below and select the text.",
                  );
                }
              }}
            >
              Copy report
            </button>
          </div>
          {copied && <p role="status">{copied}</p>}
          <details className="issue-details">
            <summary>Copy report manually</summary>
            <textarea
              aria-label="Complete issue report"
              readOnly
              rows={8}
              value={reportText(report)}
            />
          </details>
        </form>
      )}
    </section>
  );
}
