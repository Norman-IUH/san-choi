export const accents = ["uk", "us"] as const;
type Accent = typeof accents[number];
export const legacyPronunciationRepairs = ["bag", "garden"].flatMap(word =>
  accents.map(accent => [`/audio/vocabulary/${word}-${accent}.wav`, word, accent] as const));

export function vocabularyClip(id: string, kind: "word" | "example", accent: Accent) {
  const [, level, word] = id.split("/");
  return `/audio/vocabulary/v18/${level}/${word.toLowerCase().replaceAll(" ", "-")}-${kind}-${accent}.mp3`;
}

export const pronunciationDialogues = [
  { id: "red-crayon", level: "Kids", title: "The red crayon", translation: "Cho mình mượn bút sáp đỏ được không? Được, này bạn. Cảm ơn!",
    turns: ["Can I use the red crayon?", "Yes. Here you are.", "Thank you!"] },
  { id: "farm-gate", level: "Pre A1 Starters", title: "At the farm gate", translation: "Con dê ở đâu? Nó ở bên cổng. Nó đang ăn gì vậy? Nó đang ăn cỏ.",
    turns: ["Where is the goat?", "It's by the gate.", "What's it eating?", "It's eating grass."] },
  { id: "bus-stop", level: "A1 Movers", title: "Finding the bus stop", translation: "Xin hỏi, điểm dừng xe buýt ở đâu? Đi thẳng rồi rẽ trái ở thư viện. Nó có xa không? Không, đi bộ khoảng hai phút.",
    turns: ["Excuse me. Where is the bus stop?", "Go straight and turn left at the library.", "Is it far?", "No, it's about two minutes on foot."] },
  { id: "late-ferry", level: "A2 Flyers", title: "The late ferry", translation: "Chuyến phà trễ nửa giờ. Hay mình mua đồ ăn nhẹ trong lúc chờ? Ý hay đấy. Mình sẽ xem lịch xem có gì thay đổi không.",
    turns: ["The ferry is half an hour late.", "Shall we get a snack while we wait?", "Good idea. I'll check the timetable for any changes."] },
] as const;

export function dialogueClip(id: typeof pronunciationDialogues[number]["id"], accent: Accent) {
  return `/audio/vocabulary/v18/dialogues/${id}-${accent}.mp3`;
}
