import { useEffect, useState } from "react";
export function usePreference<T>(
  key: string,
  fallback: T,
  validate: (value: unknown) => value is T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const parsed: unknown = JSON.parse(
        localStorage.getItem(`hibiki-${key}`) ?? "null",
      );
      return validate(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(`hibiki-${key}`, JSON.stringify(value));
    } catch {
      /* Preferences are optional; audio storage failures are surfaced separately. */
    }
  }, [key, value]);
  return [value, setValue] as const;
}
export const stringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");
