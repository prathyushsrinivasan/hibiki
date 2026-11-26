import probe from "./aac-probe.json" with { type: "json" };

let support: Promise<boolean> | undefined;
// Some engines advertise AAC in canPlayType but lack its decoder. An embedded
// silent probe checks the real decoder without a network request or microphone.
export function supportsPackAAC(): Promise<boolean> {
  if (!support)
    support = (async () => {
      try {
        const bytes = Uint8Array.from(atob(probe.base64), (char) =>
          char.charCodeAt(0),
        );
        const context = new OfflineAudioContext(1, 1, 16000);
        await context.decodeAudioData(bytes.buffer);
        return true;
      } catch {
        return false;
      }
    })();
  return support;
}
