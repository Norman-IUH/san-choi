import { levels, type Item } from "./game";
import { phonicsModes, type PhonicsMode } from "./games/practice";

type Question = [audio: string, answer: string, wrong: [string, string], explanation: string, letters?: string[]];
const lessons: Record<PhonicsMode, { cue: string; rows: [Question, Question] }> = {
  "letter-sounds": { cue: "Nghe âm rồi chọn chữ ghi âm đó.", rows: [
    ["[[m]]", "m", ["s", "n"], "Âm /m/ được viết bằng chữ m, như ở đầu từ moon."],
    ["[[s]]", "s", ["f", "m"], "Âm /s/ được viết bằng chữ s, như ở đầu từ sun."],
  ] },
  beginning: { cue: "Nghe âm đầu rồi chọn từ bắt đầu bằng âm đó.", rows: [
    ["[[s]]", "sun", ["hat", "dog"], "Sun bắt đầu bằng /s/."],
    ["[[f]]", "fish", ["cat", "moon"], "Fish bắt đầu bằng /f/."],
  ] },
  ending: { cue: "Nghe âm rồi chọn từ kết thúc bằng âm đó.", rows: [
    ["[[m]]", "jam", ["duck", "fish"], "Cuối từ jam có âm /m/."],
    ["[[s]]", "bus", ["cup", "bag"], "Cuối từ bus có âm /s/."],
  ] },
  cvc: { cue: "Nghe rồi xếp ba chữ theo thứ tự để tạo từ.", rows: [
    ["map", "map", ["mat", "mop"], "Map có ba âm /m/, /æ/, /p/.", ["m", "a", "p"]],
    ["sun", "sun", ["sum", "son"], "Sun có ba âm /s/, /ʌ/, /n/.", ["s", "u", "n"]],
  ] },
  blending: { cue: "Nghe từng âm, nối chúng lại rồi xếp chữ để tạo từ.", rows: [
    ["[[k]] ... [[a]] ... [[t]]", "cat", ["act", "tac"], "Ghép /k/, /æ/, /t/ theo thứ tự để được cat.", ["c", "a", "t"]],
    ["[[f]] ... [[I]] ... [[S]]", "fish", ["fist", "fit"], "Ghép /f/, /ɪ/, /ʃ/ để được fish. Hai chữ sh ghi một âm.", ["f", "i", "sh"]],
  ] },
  segmenting: { cue: "Nghe cả từ rồi chọn dãy âm theo đúng thứ tự.", rows: [
    ["ship", "sh · i · p", ["s · h · i · p", "sh · p · i"], "Ship có ba âm /ʃ/, /ɪ/, /p/. Cặp sh biểu thị một âm."],
    ["lamp", "l · a · m · p", ["l · a · p", "l · a · p · m"], "Lamp có bốn âm, trong đó /m/ đứng trước /p/."],
  ] },
  rhymes: { cue: "Nghe rồi chọn từ cùng vần.", rows: [
    ["cat", "hat", ["dog", "fish"], "Cat và hat có cùng phần vần /æt/."],
    ["boat", "goat", ["bike", "bus"], "Boat và goat có cùng phần vần /əʊt/ trong giọng UK."],
  ] },
  "consonant-blends": { cue: "Nghe từ rồi chọn nhóm phụ âm em nghe ở đầu.", rows: [
    ["stop", "st", ["sp", "t"], "Stop bắt đầu bằng hai âm /s/ và /t/."],
    ["frog", "fr", ["fl", "r"], "Frog bắt đầu bằng hai âm /f/ và /r/."],
  ] },
  digraphs: { cue: "Nghe từ rồi chọn hai chữ cùng ghi một âm ở đầu.", rows: [
    ["ship", "sh", ["ch", "th"], "Trong ship, sh biểu thị âm /ʃ/."],
    ["chair", "ch", ["sh", "th"], "Trong chair, ch biểu thị âm /tʃ/."],
  ] },
  "short-long": { cue: "Nghe rồi phân biệt nguyên âm ngắn và dài.", rows: [
    ["sheep", "sheep · /iː/", ["ship · /ɪ/", "shop · /ɒ/"], "Sheep có âm /iː/. Ship có âm /ɪ/."],
    ["full", "full · /ʊ/", ["fool · /uː/", "fall · /ɔː/"], "Full có âm /ʊ/. Fool có âm /uː/."],
  ] },
  "silent-e": { cue: "Nghe rồi chọn cách viết của từ em nghe được.", rows: [
    ["cap", "cap", ["cape", "cup"], "Cap không có e ở cuối và có nguyên âm /æ/."],
    ["kite", "kite", ["kit", "cut"], "Trong kite, e cuối không phát âm và nguyên âm là /aɪ/."],
  ] },
  discrimination: { cue: "Nghe và chọn từ. Hai từ trong mỗi cặp chỉ khác một âm.", rows: [
    ["ship", "ship", ["sheep", "chip"], "Ship và sheep khác nguyên âm. Ship và chip khác âm đầu."],
    ["fan", "fan", ["van", "fin"], "Fan bắt đầu bằng /f/, van bắt đầu bằng /v/."],
  ] },
  "word-families": { cue: "Nghe rồi chọn nhóm từ có cùng phần vần.", rows: [
    ["cake", "make, lake", ["map, cap", "take, cup"], "Cake, make và lake cùng có phần vần /eɪk/."],
    ["bell", "shell, well", ["wall, ball", "bed, red"], "Bell, shell và well cùng có phần vần /el/."],
  ] },
};

export const phonicsLessonIds = Object.keys(lessons) as PhonicsMode[];
export const phonicsClips = phonicsLessonIds.flatMap(mode => lessons[mode].rows.map(([speech], index) =>
  [`/audio/phonics/${mode}-${index + 1}.mp3`, speech, "uk"] as const));

export function phonicsSample(mode: PhonicsMode) {
  const { cue, rows } = lessons[mode];
  const items: Item[] = rows.map(([, answer, wrong, explanation, letters], index) => ({
    version: 2, prompt: cue, answers: [answer], options: [answer, ...wrong], explanation,
    media: { audio: `/audio/phonics/${mode}-${index + 1}.mp3` },
    english: { level: ["letter-sounds", "cvc", "beginning", "ending"].includes(mode) ? levels[0] : levels[1], skill: "Phonics" },
    practice: { version: 1, mode, maxPlays: 0, reviewedAudio: false, showTranscript: false, letters },
  }));
  return { title: phonicsModes[mode], item: items[0], items };
}
