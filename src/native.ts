import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { useEffect, useRef } from "react";

export const isNative = Capacitor.isNativePlatform();
export const backgroundEvent = "hibiki-background";

export function useNativeApp(onBack: () => boolean) {
  const back = useRef(onBack);
  back.current = onBack;
  useEffect(() => {
    if (!isNative) return;
    let disposed = false;
    const listeners: PluginListenerHandle[] = [];
    async function setup() {
      const { App } = await import("@capacitor/app");
      if (disposed) return;
      const handles = await Promise.all([
        App.addListener("appStateChange", ({ isActive }) => {
          if (!isActive) window.dispatchEvent(new Event(backgroundEvent));
        }),
        App.addListener("backButton", () => {
          if (!back.current()) void App.minimizeApp();
        }),
      ]);
      if (disposed) handles.forEach((handle) => void handle.remove());
      else listeners.push(...handles);
    }
    void setup().catch(console.error);
    return () => {
      disposed = true;
      listeners.forEach((handle) => void handle.remove());
    };
  }, []);
}
