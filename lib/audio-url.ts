export function bundledAudioUrl(path: string) {
  return /^\/audio\/[^?#]+\.(mp3|wav)$/.test(path) ? `${path}?v=v21-kokoro-1` : path;
}
