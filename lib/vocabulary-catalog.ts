import { deckIds, englishDeckContent, englishDecks, type DeckId } from "./english-samples";
import type { BankWord } from "./vocabulary-bank";
import { vocabularyBatchB2 } from "./vocabulary-batch-b2";
import { advancedExamples, legacyExampleTranslations } from "./vocabulary-v18-examples";
import { vocabularyPronunciations } from "./vocabulary-v18-ipa";
import { vocabularyClip } from "./pronunciation-samples";

type Topic = [name: string, part: string, entries: string];
const topics: Record<DeckId, Topic[]> = {
  kids: [
    ["Alphabet", "noun", "apple:táo|ball:quả bóng|cat:con mèo|dog:con chó|egg:quả trứng|fish:con cá|hat:cái mũ|ice:đá lạnh|jam:mứt|kite:diều|lion:sư tử|moon:mặt trăng|nest:tổ chim|owl:cú|pig:lợn"],
    ["Numbers", "number", "one:một|two:hai|three:ba|four:bốn|five:năm|six:sáu|seven:bảy|eight:tám|nine:chín|ten:mười|eleven:mười một|twelve:mười hai|thirteen:mười ba|fourteen:mười bốn|fifteen:mười lăm"],
    ["Colours", "adjective", "red:đỏ|blue:xanh dương|green:xanh lá|yellow:vàng|orange:cam|pink:hồng|purple:tím|brown:nâu|black:đen|white:trắng|grey:xám|golden:vàng óng|silver:màu bạc|light blue:xanh dương nhạt|dark green:xanh lá đậm"],
    ["Animals", "noun", "bird:chim|frog:ếch|ant:kiến|bee:ong|bear:gấu|rabbit:thỏ|mouse:chuột|tiger:hổ|monkey:khỉ|elephant:voi|zebra:ngựa vằn|panda:gấu trúc|snake:rắn|turtle:rùa|giraffe:hươu cao cổ"],
    ["Shapes", "noun", "circle:hình tròn|square:hình vuông|triangle:hình tam giác|rectangle:hình chữ nhật|oval:hình bầu dục|star:hình ngôi sao|heart:hình trái tim|diamond:hình thoi|line:đường kẻ|dot:chấm|cube:khối lập phương|cone:khối nón|cylinder:khối trụ|semicircle:nửa hình tròn|spiral:đường xoắn ốc"],
    ["Classroom objects", "noun", "desk:bàn học|chair:ghế|board:bảng|bag:cặp sách|crayon:bút sáp màu|marker:bút dạ|glue:keo dán|paper:giấy|scissors:kéo|notebook:vở|pencil case:hộp bút|sharpener:gọt bút chì|clock:đồng hồ|poster:áp phích|shelf:kệ"],
    ["Toys", "noun", "doll:búp bê|teddy bear:gấu bông|toy car:ô tô đồ chơi|blocks:khối xếp hình|train set:bộ tàu đồ chơi|puzzle:bộ ghép hình|robot:rô-bốt|puppet:con rối|toy drum:trống đồ chơi|scooter:xe trượt|toy boat:thuyền đồ chơi|yo-yo:con quay yo-yo|marble:viên bi|skipping rope:dây nhảy|play dough:đất nặn"],
  ],
  starters: [
    ["Family", "noun", "mother:mẹ|father:bố|sister:chị hoặc em gái|brother:anh hoặc em trai|grandmother:bà|grandfather:ông|aunt:cô, dì hoặc bác gái|uncle:chú, cậu hoặc bác trai|cousin:anh chị em họ|parents:bố mẹ|daughter:con gái|son:con trai|baby:em bé|twins:cặp sinh đôi|family member:thành viên gia đình"],
    ["Food", "noun", "bread:bánh mì|rice:cơm|milk:sữa|juice:nước ép|cheese:phô mai|banana:chuối|pear:lê|lemon:chanh vàng|grapes:nho|carrot:cà rốt|potato:khoai tây|tomato:cà chua|sandwich:bánh mì kẹp|soup:súp|yoghurt:sữa chua"],
    ["Clothes", "noun", "shirt:áo sơ mi|T-shirt:áo thun|dress:váy liền|skirt:chân váy|jacket:áo khoác ngắn|coat:áo khoác ngoài|trousers:quần dài|shorts:quần đùi|socks:tất|shoes:giày|boots:ủng|cap:mũ lưỡi trai|scarf:khăn quàng|belt:thắt lưng|gloves:găng tay"],
    ["Body", "noun", "head:đầu|hair:tóc|face:khuôn mặt|eye:mắt|ear:tai|nose:mũi|mouth:miệng|tooth:răng|tongue:lưỡi|neck:cổ|shoulder:vai|arm:cánh tay|hand:bàn tay|finger:ngón tay|foot:bàn chân"],
    ["Home", "noun", "kitchen:nhà bếp|bedroom:phòng ngủ|bathroom:phòng tắm|living room:phòng khách|garden:vườn|door:cửa ra vào|window:cửa sổ|stairs:cầu thang|bed:giường|sofa:ghế sô pha|lamp:đèn|cupboard:tủ đựng đồ|mirror:gương|floor:sàn nhà|wall:bức tường"],
    ["School", "noun", "teacher:giáo viên|student:học sinh|classroom:phòng học|playground:sân chơi|school library:thư viện trường|lesson:bài học|homework:bài tập về nhà|question:câu hỏi|answer:câu trả lời|classmate:bạn cùng lớp|lunch box:hộp cơm trưa|paintbrush:cọ vẽ|computer:máy tính|word:từ|sentence:câu"],
    ["Animals", "noun", "chicken:gà|donkey:lừa|rabbit:thỏ|kitten:mèo con|puppy:chó con|lamb:cừu con|calf:bê con|duckling:vịt con|hen:gà mái|turkey:gà tây|goose:ngỗng|parrot:vẹt|hamster:chuột hamster|goldfish:cá vàng|dolphin:cá heo"],
  ],
  movers: [
    ["Daily routines", "verb phrase", "wake up:thức giấc|get dressed:mặc quần áo|brush your teeth:đánh răng|make the bed:dọn giường|have breakfast:ăn sáng|pack your bag:soạn cặp|leave home:rời nhà|catch the bus:bắt xe buýt|do your homework:làm bài tập về nhà|feed the pet:cho thú cưng ăn|set the table:dọn bàn ăn|wash the dishes:rửa bát|tidy your room:dọn phòng|take a shower:tắm vòi sen|go to bed:đi ngủ"],
    ["Places", "noun", "museum:bảo tàng|market:chợ|library:thư viện|hospital:bệnh viện|cinema:rạp chiếu phim|sports centre:trung tâm thể thao|supermarket:siêu thị|post office:bưu điện|police station:đồn cảnh sát|bus stop:điểm dừng xe buýt|town hall:tòa thị chính|bookshop:hiệu sách|swimming pool:bể bơi|park entrance:lối vào công viên|town square:quảng trường thị trấn"],
    ["Transport", "noun", "bicycle:xe đạp|motorbike:xe máy|taxi:xe taxi|tram:xe điện mặt đất|lorry:xe tải|helicopter:trực thăng|ferry:phà|coach:xe khách đường dài|underground:tàu điện ngầm|ticket:vé|platform:sân ga|passenger:hành khách|driver:tài xế|station:nhà ga|seat belt:dây an toàn"],
    ["Weather", "adjective", "sunny:có nắng|cloudy:nhiều mây|windy:có gió|rainy:có mưa|stormy:có giông|foggy:có sương mù|snowy:có tuyết|icy:đóng băng|dry:khô|wet:ướt|warm:ấm|cool:mát|hot:nóng|cold:lạnh|freezing:rét buốt"],
    ["Sports", "noun", "badminton:cầu lông|basketball:bóng rổ|football:bóng đá|tennis:quần vợt|volleyball:bóng chuyền|swimming:bơi lội|skating:trượt băng|cycling:đạp xe|running:chạy bộ|gymnastics:thể dục dụng cụ|goal:bàn thắng|team:đội|match:trận đấu|racket:vợt|helmet:mũ bảo hiểm"],
    ["Health", "noun", "headache:đau đầu|toothache:đau răng|stomach ache:đau bụng|cough:cơn ho|sore throat:đau họng|temperature:thân nhiệt|bandage:băng y tế|dentist:nha sĩ|nurse:y tá|doctor:bác sĩ|medicine:thuốc|knee:đầu gối|elbow:khuỷu tay|back:lưng|rest:sự nghỉ ngơi"],
    ["Activities", "verb phrase", "fly a kite:thả diều|paint a picture:vẽ một bức tranh|make a model:làm mô hình|read a comic:đọc truyện tranh|bake a cake:nướng bánh|plant a tree:trồng một cây|go fishing:đi câu cá|visit a museum:thăm bảo tàng|build a sandcastle:xây lâu đài cát|take a photo:chụp ảnh|learn a song:học một bài hát|walk the dog:dắt chó đi dạo|play chess:chơi cờ vua|write a postcard:viết bưu thiếp|go on a picnic:đi dã ngoại"],
  ],
  flyers: [
    ["Travel", "noun", "journey:chuyến đi|destination:điểm đến|luggage:hành lý|suitcase:va li|passport:hộ chiếu|boarding pass:thẻ lên máy bay|departure:giờ hoặc việc khởi hành|arrival:giờ hoặc việc đến|route:lộ trình|timetable:lịch trình|travel guide:sách hướng dẫn du lịch|youth hostel:nhà nghỉ giá rẻ cho khách trẻ|delay:sự chậm trễ|border:biên giới|return ticket:vé khứ hồi"],
    ["Environment", "noun", "habitat:môi trường sống|wildlife:động vật hoang dã|litter:rác vứt bừa bãi|recycling bin:thùng rác tái chế|rainforest:rừng mưa nhiệt đới|freshwater:nước ngọt|drought:hạn hán|flood:lũ lụt|solar energy:năng lượng mặt trời|coastline:đường bờ biển|air quality:chất lượng không khí|food waste:thức ăn bỏ đi|seedling:cây con|soil:đất trồng|shelter:nơi trú ẩn"],
    ["Technology", "noun", "screen:màn hình|keyboard:bàn phím|speaker:loa|headphones:tai nghe|charger:bộ sạc|battery:pin|website:trang web|password:mật khẩu|folder:thư mục|link:đường liên kết|attachment:tệp đính kèm|search engine:công cụ tìm kiếm|video call:cuộc gọi video|download:tệp đã tải xuống|update:bản cập nhật"],
    ["Adventures", "noun", "explorer:nhà thám hiểm|compass:la bàn|backpack:ba lô|torch:đèn pin|trail:đường mòn|campsite:bãi cắm trại|waterfall:thác nước|cliff:vách đá|valley:thung lũng|cave:hang động|island:hòn đảo|footprint:dấu chân|rope:dây thừng|rescue:cuộc giải cứu|treasure:kho báu"],
    ["Feelings", "adjective", "curious:tò mò|confident:tự tin|proud:tự hào|nervous:lo lắng|relieved:nhẹ nhõm|grateful:biết ơn|annoyed:bực mình|disappointed:thất vọng|confused:bối rối|embarrassed:ngượng ngùng|excited:hào hứng|worried:lo lắng|calm:bình tĩnh|surprised:ngạc nhiên|lonely:cô đơn"],
    ["Stories", "noun", "character:nhân vật|setting:bối cảnh|chapter:chương|plot:cốt truyện|ending:phần kết|beginning:phần mở đầu|narrator:người kể chuyện|dialogue:lời thoại|mystery:bí ẩn|clue:manh mối|adventure:cuộc phiêu lưu|event:sự kiện|scene:cảnh|title:tiêu đề|illustration:hình minh họa"],
    ["Communication", "verb", "explain:giải thích|describe:miêu tả|invite:mời|suggest:đề xuất|promise:hứa|agree:đồng ý|disagree:không đồng ý|reply:trả lời|whisper:thì thầm|announce:thông báo|repeat:lặp lại|remind:nhắc nhở|apologise:xin lỗi|introduce:giới thiệu|interrupt:ngắt lời"],
  ],
};

const starterTags = { kids: "Classroom objects", starters: "Animals", movers: "Places", flyers: "Environment" } as const;
const earlyEntries: Record<string, [ipa: string, example: string]> = {
  apple: ["/ˈæpəl/", "Put an apple in my lunch box."],
  ball: ["/bɔːl/", "Roll the ball to me."],
  cat: ["/kæt/", "The cat is on the blue mat."],
  dog: ["/dɒɡ/", "My dog has a red toy."],
  egg: ["/eɡ/", "There is an egg in the bowl."],
  fish: ["/fɪʃ/", "The fish swims under the rock."],
  hat: ["/hæt/", "Put on your yellow hat."],
  ice: ["/aɪs/", "There is ice in my cup."],
  bread: ["/bred/", "We need bread for our sandwiches."],
  rice: ["/raɪs/", "Put the rice next to the carrots."],
  milk: ["/mɪlk/", "I drink milk with my breakfast."],
  cheese: ["/tʃiːz/", "Add some cheese to my sandwich, please."],
  banana: ["/bəˈnɑːnə/", "There is one banana in the fruit bowl."],
  pear: ["/peə/", "Can I have the green pear, please?"],
  lemon: ["/ˈlemən/", "Cut the lemon into two pieces."],
  grapes: ["/ɡreɪps/", "I washed the grapes before lunch."],
};

export const starterLessons = deckIds.map(id => ({
  id, title: englishDecks[id].title, level: englishDecks[id].level, topic: starterTags[id], unit: "Unit 1",
  keys: englishDeckContent(id).map(item => `catalog/${id}/${item.prompt}`),
}));

const vocabularyBase: BankWord[] = deckIds.flatMap(id => [
  ...englishDeckContent(id).map((item): BankWord => ({
    id: `catalog/${id}/${item.prompt}`, word: item.prompt, meaning: item.answers[0], level: englishDecks[id].level,
    topic: starterTags[id], part: ["protect", "collect", "improve", "recycle", "cross"].includes(item.prompt) ? "verb"
      : item.prompt === "opposite" ? "preposition" : item.prompt === "straight" ? "adverb" : "noun",
    ipa: item.english!.ipa ?? "", example: item.english!.example ?? "", related: "",
    image: ["book", "pencil"].includes(item.prompt) ? `/illustrations/puzzles/${item.prompt}.webp` : undefined,
  })),
  ...topics[id].flatMap(([topic, part, entries]) => entries.split("|").map((entry): BankWord => {
    const [word, meaning] = entry.split(":");
    const early = (id === "kids" || id === "starters") && earlyEntries[word];
    return { id: `catalog/${id}/${word}`, word, meaning, part, level: englishDecks[id].level, topic,
      ipa: early ? early[0] : "", example: early ? early[1] : "", related: "" };
  })),
]);

const enrichment = new Map(vocabularyBatchB2.entries.map(entry => [entry[0], entry] as const));
const examples = new Map<string, { example?: string; example_vi: string; related?: string }>();
for (const source of [legacyExampleTranslations, advancedExamples]) {
  let level = "";
  for (const line of source.trim().split("\n")) {
    if (line.startsWith("[")) {
      level = line.slice(1, -1);
      continue;
    }
    const [word, first, translation, related] = line.split("|");
    const id = `catalog/${level}/${word}`;
    if (!first || examples.has(id)) throw new Error(`Ví dụ V1.8 chưa hợp lệ: ${id}`);
    examples.set(id, translation ? { example: first, example_vi: translation, ...(related && { related }) } : { example_vi: first });
  }
}
const newWords: BankWord[] = [
  { id: "catalog/kids/open", word: "open", meaning: "mở", level: englishDecks.kids.level,
    topic: "Classroom instructions", part: "verb", ipa: "/ˈəʊpən/", example: "Open your book, please.",
    example_vi: "Hãy mở sách nhé.", related: "Cụm từ: open a book · Trái nghĩa: close" },
  { id: "catalog/starters/water the plants", word: "water the plants", meaning: "tưới cây", level: englishDecks.starters.level,
    topic: "Helping at home", part: "verb phrase", ipa: "", example: "I water the plants on Sundays.",
    example_vi: "Em tưới cây vào Chủ nhật.", related: "Cụm từ: water the plants in the morning" },
  { id: "catalog/movers/bin", word: "bin", meaning: "thùng rác", level: englishDecks.movers.level,
    topic: "Looking after our school", part: "noun", ipa: "/bɪn/", example: "Put the apple core in the bin.",
    example_vi: "Hãy bỏ lõi táo vào thùng rác.", related: "Cụm từ: empty the bin · Từ Mỹ: trash can" },
  { id: "catalog/flyers/predict", word: "predict", meaning: "dự đoán", level: englishDecks.flyers.level,
    topic: "Reading strategies", part: "verb", ipa: "/prɪˈdɪkt/", example: "Use the title to predict what will happen.",
    example_vi: "Hãy dùng tiêu đề để dự đoán điều sẽ xảy ra.", related: "Họ từ: prediction · Cụm từ: predict the ending" },
];
const editedEntries: Record<string, Partial<BankWord>> = {
  "catalog/kids/apple": { ipa_us: "/ˈæpəl/", related: "Cụm từ: a red apple, apple juice" },
  "catalog/kids/ball": { ipa_us: "/bɔl/", related: "Cụm từ: bounce a ball, kick a ball" },
  "catalog/kids/book": { ipa_us: "/bʊk/", related: "Cụm từ: open a book, read a book" },
  "catalog/kids/cat": { ipa_us: "/kæt/", related: "Từ liên quan: kitten · Cụm từ: a black cat" },
  "catalog/kids/cone": { example: "Roll the paper into a cone.", example_vi: "Hãy cuộn giấy thành hình nón." },
  "catalog/kids/fish": { ipa_us: "/fɪʃ/", related: "Dạng số nhiều thường dùng: fish · Cụm từ: a school of fish" },
  "catalog/kids/frog": { ipa_us: "/frɑɡ/", related: "Từ liên quan: tadpole · Cụm từ: a green frog" },
  "catalog/kids/hat": { ipa_us: "/hæt/", related: "Cụm từ: put on a hat, take off a hat" },
  "catalog/kids/kite": { ipa_us: "/kaɪt/", related: "Cụm từ: fly a kite" },
  "catalog/kids/mouse": { related: "Dạng số nhiều: mice · Cụm từ: a field mouse" },
  "catalog/kids/pencil": { ipa_us: "/ˈpensəl/", related: "Cụm từ: sharpen a pencil · Từ liên quan: pencil case" },
  "catalog/kids/white": { related: "Cụm từ: white paper, a white cloud · Trái nghĩa theo màu: black" },
  "catalog/starters/banana": { ipa_us: "/bəˈnænə/", related: "Cụm từ: peel a banana, a ripe banana" },
  "catalog/starters/duck": { ipa_us: "/dʌk/", related: "Từ liên quan: duckling · Cụm từ: feed the ducks" },
  "catalog/starters/foot": { ipa_us: "/fʊt/", related: "Dạng số nhiều: feet · Cụm từ: on foot" },
  "catalog/starters/goose": { related: "Dạng số nhiều: geese" },
  "catalog/starters/lesson": { related: "Cụm từ: have a lesson, a music lesson" },
  "catalog/starters/school library": { related: "Cụm từ: borrow a book from the school library, a library book" },
  "catalog/starters/rice": { ipa_us: "/raɪs/", related: "Cụm từ: cook rice, a bowl of rice" },
  "catalog/starters/sheep": { ipa_us: "/ʃip/", related: "Dạng số nhiều: sheep · Từ liên quan: lamb" },
  "catalog/starters/student": { related: "Gần nghĩa trong trường học: pupil · Cụm từ: a new student" },
  "catalog/starters/tooth": { related: "Dạng số nhiều: teeth · Cụm từ: brush your teeth" },
  "catalog/starters/T-shirt": { ipa: "/ˈtiː ʃɜːt/", ipa_us: "/ˈtiː ʃɝt/", related: "Cụm từ: wear a T-shirt, a cotton T-shirt" },
  "catalog/starters/window": { ipa_us: "/ˈwɪndoʊ/", related: "Cụm từ: open the window · Trái nghĩa: close the window (cụm từ)" },
  "catalog/movers/bicycle": { related: "Gần nghĩa: bike · Cụm từ: ride a bicycle" },
  "catalog/movers/cold": { related: "Cụm từ: cold weather · Trái nghĩa: hot · So sánh: colder, coldest" },
  "catalog/movers/cool": { related: "Cụm từ: cool air, a cool day · So sánh: cooler, coolest" },
  "catalog/movers/dry": { related: "Cụm từ: dry clothes · Trái nghĩa: wet · So sánh: drier, driest" },
  "catalog/movers/get dressed": { related: "Cụm từ: get dressed for school · Trái nghĩa: get undressed" },
  "catalog/movers/market": { ipa_us: "/ˈmɑrkɪt/", related: "Cụm từ: go to the market, a fruit market" },
  "catalog/movers/museum": { related: "Cụm từ: visit a museum, a science museum" },
  "catalog/movers/nurse": { related: "Cụm từ: a school nurse, talk to a nurse" },
  "catalog/movers/passenger": { related: "Cụm từ: a bus passenger, pick up passengers" },
  "catalog/movers/set the table": { meaning: "bày bàn ăn", example_vi: "Bạn bày bàn ăn cho bốn người được không?", related: "Cụm từ: set the table for dinner · Trái nghĩa theo thao tác: clear the table" },
  "catalog/movers/ticket": { ipa_us: "/ˈtɪkɪt/", related: "Cụm từ: buy a ticket, a train ticket" },
  "catalog/movers/tram": { ipa: "/træm/", ipa_us: "/træm/", related: "Cụm từ: catch a tram, a tram stop · Từ Mỹ thường gặp: streetcar" },
  "catalog/movers/wake up": { related: "Cụm từ: wake up early · Quá khứ: woke up" },
  "catalog/movers/windy": { related: "Họ từ: wind · Cụm từ: a windy day" },
  "catalog/flyers/announce": { related: "Họ từ: announcement · Cụm từ: announce the winner" },
  "catalog/flyers/arrival": { related: "Họ từ: arrive · Trái nghĩa trong lịch trình: departure" },
  "catalog/flyers/confused": { related: "Họ từ: confuse, confusing, confusion · Cụm từ: feel confused" },
  "catalog/flyers/departure": { related: "Họ từ: depart · Trái nghĩa trong lịch trình: arrival" },
  "catalog/flyers/disappointed": { related: "Họ từ: disappoint, disappointment · Cụm từ: be disappointed with" },
  "catalog/flyers/download": { ipa: "/ˈdaʊnləʊd/", ipa_us: "/ˈdaʊnloʊd/" },
  "catalog/flyers/habitat": { related: "Cụm từ: a natural habitat, protect a habitat" },
  "catalog/flyers/journey": { ipa: "/ˈdʒɜːni/", ipa_us: "/ˈdʒɝni/" },
  "catalog/flyers/luggage": { related: "Gần nghĩa: baggage · Cụm từ: a piece of luggage" },
  "catalog/flyers/protect": { related: "Họ từ: protection, protective · Cụm từ: protect from the rain" },
  "catalog/flyers/recycle": { related: "Họ từ: recycling, recyclable · Cụm từ: recycle paper" },
  "catalog/flyers/relieved": { related: "Họ từ: relieve, relief · Cụm từ: feel relieved" },
  "catalog/flyers/trail": { related: "Cụm từ: follow a trail, a hiking trail · Gần nghĩa: path" },
};
const pictures: Record<string, string> = {
  "catalog/kids/apple": "/illustrations/starters/apple.webp",
  "catalog/kids/bag": "/illustrations/puzzles/bag.webp",
  "catalog/kids/ball": "/illustrations/starters/ball.webp",
  "catalog/kids/cat": "/illustrations/starters/cat.webp",
  "catalog/kids/fish": "/illustrations/movers/fish.webp",
  "catalog/kids/frog": "/illustrations/starters/frog.webp",
  "catalog/kids/hat": "/illustrations/starters/hat.webp",
  "catalog/kids/kite": "/illustrations/starters/kite.webp",
  "catalog/kids/rabbit": "/illustrations/movers/rabbit.webp",
  "catalog/starters/banana": "/illustrations/starters/banana.webp",
  "catalog/starters/bread": "/illustrations/starters/bread.webp",
  "catalog/starters/duck": "/illustrations/starters/duck.webp",
  "catalog/starters/lemon": "/illustrations/movers/lemon.webp",
  "catalog/starters/milk": "/illustrations/starters/milk.webp",
  "catalog/starters/pear": "/illustrations/movers/pear.webp",
  "catalog/starters/sandwich": "/illustrations/movers/sandwich.webp",
  "catalog/starters/scarf": "/illustrations/movers/scarf.webp",
  "catalog/movers/bicycle": "/illustrations/movers/v18-bicycle.webp",
  "catalog/movers/helmet": "/illustrations/movers/helmet.webp",
  "catalog/movers/tram": "/illustrations/movers/v18-tram.webp",
  "catalog/movers/ticket": "/illustrations/movers/v18-ticket.webp",
  "catalog/flyers/compass": "/illustrations/flyers/compass.webp",
  "catalog/flyers/rope": "/illustrations/flyers/rope.webp",
  "catalog/flyers/suitcase": "/illustrations/flyers/suitcase.webp",
  "catalog/flyers/torch": "/illustrations/flyers/flashlight.webp",
};

if (examples.size !== vocabularyBase.length || vocabularyBase.some(word => !examples.has(word.id))) {
  throw new Error("Có ví dụ V1.8 không khớp mã từ trong danh mục.");
}

const words = [...vocabularyBase, ...newWords];
const catalogIds = new Set(words.map(word => word.id));
if ([...Object.keys(editedEntries), ...Object.keys(pictures)].some(id => !catalogIds.has(id))) {
  throw new Error("Có nội dung biên tập V1.8 không khớp mã từ trong danh mục.");
}

export const vocabularyCatalog = words.map((word): BankWord => {
  const draft = enrichment.get(word.id as typeof vocabularyBatchB2.entries[number][0]);
  const [, ipa, example] = draft ?? [];
  const [ukIpa, usIpa] = vocabularyPronunciations[word.id] ?? [];
  return { ...word, ipa: ipa || word.ipa || ukIpa || "", ipa_us: usIpa, example: example || word.example,
    ...examples.get(word.id),
    ...editedEntries[word.id],
    image: pictures[word.id] ?? word.image,
    uk: vocabularyClip(word.id, "word", "uk"), us: vocabularyClip(word.id, "word", "us") };
});
