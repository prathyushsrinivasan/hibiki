// PCM fallback for engines without Web Audio (including some Windows WebKit builds).
export function decodePcmWav(bytes: ArrayBuffer): AudioBuffer {
  const view = new DataView(bytes);
  const tag = (at: number) =>
    String.fromCharCode(...new Uint8Array(bytes, at, 4));
  if (bytes.byteLength < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE")
    throw new Error(
      "This browser needs a PCM WAV file. Try another browser for MP3, M4A, or OGG.",
    );
  let format = 0,
    channels = 0,
    rate = 0,
    bits = 0,
    dataOffset = 0,
    dataLength = 0;
  for (let offset = 12; offset + 8 <= bytes.byteLength; ) {
    const id = tag(offset),
      size = view.getUint32(offset + 4, true),
      start = offset + 8;
    if (start + size > bytes.byteLength)
      throw new Error("This WAV file is incomplete.");
    if (id === "fmt " && size >= 16) {
      format = view.getUint16(start, true);
      channels = view.getUint16(start + 2, true);
      rate = view.getUint32(start + 4, true);
      bits = view.getUint16(start + 14, true);
    }
    if (id === "data") {
      dataOffset = start;
      dataLength = size;
    }
    offset = start + size + (size % 2);
  }
  if (
    ![1, 3].includes(format) ||
    !channels ||
    channels > 8 ||
    rate < 8000 ||
    rate > 192000 ||
    ![8, 16, 24, 32].includes(bits) ||
    (format === 3 && bits !== 32) ||
    !dataOffset
  )
    throw new Error(
      "Unsupported WAV encoding. Use PCM WAV or a browser with Web Audio.",
    );
  const stride = bits / 8,
    length = Math.floor(dataLength / stride / channels);
  if (length / rate > 600) throw new Error("Choose a source under 10 minutes.");
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  for (let i = 0; i < length; i++)
    for (let ch = 0; ch < channels; ch++) {
      const at = dataOffset + (i * channels + ch) * stride;
      let value = 0;
      if (format === 3) value = view.getFloat32(at, true);
      else if (bits === 8) value = (view.getUint8(at) - 128) / 128;
      else if (bits === 16) value = view.getInt16(at, true) / 32768;
      else if (bits === 24) {
        let n =
          view.getUint8(at) |
          (view.getUint8(at + 1) << 8) |
          (view.getUint8(at + 2) << 16);
        if (n & 0x800000) n -= 0x1000000;
        value = n / 8388608;
      } else value = view.getInt32(at, true) / 2147483648;
      data[ch][i] = Number.isFinite(value)
        ? Math.max(-1, Math.min(1, value))
        : 0;
    }
  return {
    sampleRate: rate,
    length,
    duration: length / rate,
    numberOfChannels: channels,
    getChannelData: (ch: number) => data[ch],
  } as AudioBuffer;
}
