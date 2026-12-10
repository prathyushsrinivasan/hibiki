import { useCallback, useEffect, useRef, useState } from "react";
import { backgroundEvent } from "./native";
export type PlaybackOptions = {
  start?: number;
  end?: number;
  repeat?: boolean;
  repeatStart?: number;
  then?: () => void;
  owned?: boolean;
  fallbackUrl?: string;
};
export function usePlayback(
  speed: number,
  loop: boolean,
  onError: (message: string) => void,
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState("");
  const [cursor, setCursor] = useState(0);
  const settings = useRef({ speed, loop, onError });
  settings.current = { speed, loop, onError };
  const owned = useRef("");
  const frame = useRef(0);
  const generation = useRef(0);
  const stopAudio = useCallback(() => {
    generation.current++;
    cancelAnimationFrame(frame.current);
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    audioRef.current = null;
    if (owned.current) URL.revokeObjectURL(owned.current);
    owned.current = "";
    setPlaying("");
    setCursor(0);
  }, []);
  const play = useCallback(
    (url: string, name: string, options: PlaybackOptions = {}): void => {
      if (!url) return;
      if (audioRef.current?.dataset.name === name) {
        if (options.owned) URL.revokeObjectURL(url);
        stopAudio();
        return;
      }
      stopAudio();
      const token = generation.current;
      const audio = new Audio(url);
      audio.dataset.name = name;
      audioRef.current = audio;
      if (options.owned) owned.current = url;
      audio.playbackRate = settings.current.speed;
      audio.preservesPitch = true;
      const start = options.start ?? 0;
      audio.currentTime = start;
      const ended = () => {
        if (token !== generation.current) return;
        if (options.repeat || (name === "reference" && settings.current.loop)) {
          audio.currentTime = options.repeatStart ?? start;
          void audio.play().catch(failed);
          return;
        }
        const then = options.then;
        stopAudio();
        then?.();
      };
      const failed = () => {
        if (token !== generation.current) return;
        stopAudio();
        if (options.fallbackUrl) {
          play(options.fallbackUrl, name, {
            ...options,
            fallbackUrl: undefined,
            owned: false,
          });
          return;
        }
        settings.current.onError(
          "Playback failed. Tap Listen to retry or choose another clip.",
        );
      };
      let lastUpdate = 0;
      const tick = () => {
        if (token !== generation.current) return;
        if (performance.now() - lastUpdate > 80) {
          setCursor(audio.currentTime);
          lastUpdate = performance.now();
        }
        if (options.end !== undefined && audio.currentTime >= options.end)
          ended();
        if (token === generation.current)
          frame.current = requestAnimationFrame(tick);
      };
      audio.onended = ended;
      audio.onerror = failed;
      setPlaying(name);
      void audio
        .play()
        .then(() => {
          if (token === generation.current)
            frame.current = requestAnimationFrame(tick);
        })
        .catch(failed);
    },
    [stopAudio],
  );
  const playBlob = useCallback(
    async (
      blob: Blob | Promise<Blob>,
      name: string,
      options: PlaybackOptions = {},
    ) => {
      if (audioRef.current?.dataset.name === name) {
        stopAudio();
        return;
      }
      stopAudio();
      const token = generation.current;
      try {
        const value = await blob;
        if (generation.current !== token) return;
        play(URL.createObjectURL(value), name, { ...options, owned: true });
      } catch (error) {
        if (generation.current !== token) return;
        settings.current.onError(
          error instanceof Error
            ? error.message
            : "Recording could not be loaded.",
        );
      }
    },
    [play, stopAudio],
  );
  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = Math.max(
        0,
        Math.min(Number.isFinite(audio.duration) ? audio.duration : time, time),
      );
      setCursor(audio.currentTime);
    }
  }, []);
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);
  useEffect(() => stopAudio, [stopAudio]);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stopAudio();
    };
    window.addEventListener(backgroundEvent, stopAudio);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener(backgroundEvent, stopAudio);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [stopAudio]);
  return { audioRef, playing, cursor, play, playBlob, stopAudio, seek };
}
