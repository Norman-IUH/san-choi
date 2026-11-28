export const signals = {
  quiet: { title: "Im lặng", color: "#ed6269", detail: "Giữ yên lặng và lắng nghe.", frequency: 370 },
  group: { title: "Thảo luận nhóm", color: "#ffd06f", detail: "Trao đổi nhỏ với các bạn trong nhóm.", frequency: 466 },
  work: { title: "Làm bài", color: "#8fdfa3", detail: "Bắt đầu làm bài.", frequency: 523 },
  break: { title: "Nghỉ giải lao", color: "#8fdfa3", detail: "Đến giờ nghỉ giải lao.", frequency: 587 },
} as const;

export type ClassroomSignal = keyof typeof signals;

export function playClassroomTone(frequencies: readonly number[]) {
  let context: AudioContext | undefined;
  try {
    context = new AudioContext();
    const audio = context;
    const now = context.currentTime;
    const stop = () => { if (audio.state !== "closed") void audio.close().catch(() => {}); };
    frequencies.forEach((frequency, index) => {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      const start = now + index * .16;
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(.08, start);
      volume.gain.exponentialRampToValueAtTime(.001, start + .2);
      tone.connect(volume).connect(audio.destination);
      if (index === frequencies.length - 1) tone.onended = stop;
      tone.start(start);
      tone.stop(start + .21);
    });
    void audio.resume().catch(stop);
    return stop;
  } catch {
    if (context) void context.close().catch(() => {});
    return undefined;
  }
}
