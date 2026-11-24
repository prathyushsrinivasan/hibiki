import { useEffect, useRef, useState } from "react";
import { emptyLearning, validateLearning } from "./learning";
import type { LearningState } from "./learning";
import { loadLearning, saveLearning } from "./storage";

export function useLearning() {
  const [state, setState] = useState<LearningState>(emptyLearning);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const current = useRef(state),
    locked = useRef(false);
  const request = useRef(0);
  async function reload() {
    if (locked.current) return;
    const token = ++request.current;
    setReady(false);
    try {
      const loaded = await loadLearning();
      if (token !== request.current) return;
      current.current = loaded;
      setState(loaded);
      setReady(true);
      setError("");
    } catch (e) {
      if (token === request.current)
        setError(
          e instanceof Error
            ? e.message
            : "Learning progress could not be loaded.",
        );
    }
  }
  useEffect(() => {
    void reload();
    return () => {
      request.current++;
    };
  }, []);
  async function commit(update: (value: LearningState) => LearningState) {
    if (!ready || locked.current) return false;
    locked.current = true;
    setSaving(true);
    try {
      const previous = current.current;
      const next = validateLearning({
        ...update(previous),
        revision: previous.revision + 1,
      });
      await saveLearning(next, previous.revision);
      current.current = next;
      setState(next);
      setError("");
      return true;
    } catch (e) {
      setError(
        `Progress was not saved. ${e instanceof Error ? e.message : "Device storage is unavailable."} You can retry this step.`,
      );
      return false;
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }
  return { state, ready, saving, error, commit, reload };
}
