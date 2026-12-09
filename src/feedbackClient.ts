import type { IssueContext, IssueReport } from "./feedback";
import { validReport } from "./feedback";

export const feedbackEndpoint = (
  import.meta.env.VITE_FEEDBACK_URL ??
  "https://hibiki-feedback.hibiki-prathyushsrinivasan.workers.dev/issues"
).trim();
const drafts = new Map<string, IssueReport>();
export function draftKey(context: IssueContext) {
  return `hibiki:issue-draft:${JSON.stringify([context.page, context.word?.id ?? context.sentence?.id ?? "", context.setId ?? "", context.language])}`;
}
export function readDraft(context: IssueContext): IssueReport {
  const key = draftKey(context);
  if (drafts.has(key)) return drafts.get(key)!;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || "null");
    if (validReport(saved, true)) return saved;
  } catch {
    /* Storage may be unavailable; keep a draft in memory. */
  }
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    category: "other",
    description: "",
    context,
  };
}
export function saveDraft(report: IssueReport): boolean {
  const key = draftKey(report.context);
  drafts.set(key, report);
  try {
    localStorage.setItem(key, JSON.stringify(report));
    return true;
  } catch {
    return false;
  }
}
export function removeDraft(report: IssueReport) {
  const key = draftKey(report.context);
  drafts.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    /* In-memory draft removed. */
  }
}

export async function submitIssue(report: IssueReport): Promise<number> {
  if (!feedbackEndpoint || new URL(feedbackEndpoint).protocol !== "https:")
    throw new Error(
      "Issue delivery hasn't been connected yet. You can keep this draft or copy the report.",
    );
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(feedbackEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      body: JSON.stringify(report),
      signal: controller.signal,
    });
    if (response.status === 429)
      throw new Error(
        "Too many reports just now. Please wait a minute and try again. Your draft is kept.",
      );
    if (!response.ok)
      throw new Error(
        "The issue service couldn't accept the report. Your draft is kept. Please try again later.",
      );
    const result: unknown = await response.json();
    if (
      !result ||
      typeof result !== "object" ||
      !("number" in result) ||
      !("reportId" in result) ||
      result.reportId !== report.id ||
      !Number.isSafeInteger(result.number) ||
      (result.number as number) <= 0
    )
      throw new Error(
        "Delivery couldn't be confirmed. Your draft is kept; a retry may send the report again.",
      );
    return result.number as number;
  } catch (error) {
    if (
      error instanceof TypeError ||
      error instanceof SyntaxError ||
      controller.signal.aborted
    )
      throw new Error(
        "Couldn't confirm delivery. Check your connection and try again. Your draft is kept; a retry may send the report again.",
      );
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
