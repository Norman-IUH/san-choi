import type { CambridgeLevel, CambridgePart } from "./games/starters";

type Change = { prompt: string; answer?: string; alternatives?: string[]; config?: Partial<CambridgePart>; explanation?: string };
type Writing = [prompt: string, answer: string, ...alternatives: string[]];
type Choice = [prompt: string, choices: string[], answer: number];
type Edition = { title: string; listening: Change[][]; reading: Change[][]; speaking: Change[][];
  audio: readonly (string | readonly string[])[] };

const letters = "ABCDEFGH";
const image = (level: CambridgeLevel, key: string) => `/illustrations/${level}/${key}.webp`;
const cards = (level: CambridgeLevel, names: string[], labelled = false) =>
  names.map((name, i) => ({ value: labelled ? letters[i] : name, image: image(level, name) }));
const textRows = (rows: Writing[], config?: Partial<CambridgePart>): Change[] =>
  rows.map(([prompt, answer, ...alternatives]) => ({ prompt, answer, config, alternatives }));
const choices = (rows: Choice[], passage?: string, copyWord?: boolean): Change[] =>
  rows.map(([prompt, options, i]) => ({ prompt, answer: options[i], config: { choices: options, passage, copyWord } }));
const gaps = (answers: string[], config: Partial<CambridgePart>, label = "Write the word for gap"): Change[] =>
  answers.map((answer, i) => ({ prompt: `${label} ${i + 1}.`, answer, config }));
const rules = (rows: Change[], notes: string[]) => rows.map((row, index) => ({ ...row, explanation: notes[index] }));
const illustratedChoices = (level: CambridgeLevel, rows: [string, string[], number][]): Change[] =>
  rows.map(([prompt, keys, i]) => ({ prompt, answer: letters[i], config: { cards: cards(level, keys, true) } }));
const speech = (prompt: string, teacher: string, guide: string, config?: Partial<CambridgePart>): Change[] =>
  [{ prompt, config: { ...config, teacher, guide } }];

const picnicFacts = "Our picnic\n\nWe take a (1) ___ to the park. There is a (2) ___ in it to read. We have an (3) ___ and some (4) ___ to eat. We can see a (5) ___ in the sky.";
const starters: Edition = {
  title: "A picnic in the park",
  listening: [
    textRows([["Sue", "1"], ["Hugo", "4"], ["Anna", "3"], ["Nick", "5"], ["Dan", "2"]]),
    textRows([["What is the boy's name?", "Tom"], ["How old is Tom?", "8", "eight"], ["What is his friend's name?", "Kim"],
      ["How many cakes are there?", "10", "ten"], ["Which bus do they take?", "6", "six"]]),
    illustratedChoices("starters", [
      ["What is under the chair?", ["ball", "book", "hat"], 0], ["What did Ben draw?", ["cat", "frog", "duck"], 2],
      ["What fruit does Kim want?", ["apple", "banana", "eggs"], 1], ["What goes in the bag?", ["pencil", "hat", "book"], 2],
      ["Which thing is green?", ["kite", "train", "ball"], 0],
    ]),
    textRows([["Ball 1", "1:red"], ["Ball 2", "2:green"], ["Ball 3", "3:purple"], ["Ball 4", "4:orange"], ["Ball 5", "5:yellow"]]),
  ],
  audio: [
    "Can you see the person on the far left? That's Sue. Where's Hugo? He's the fourth person from the left. Oh yes. Anna is the third person from the left. Is Nick beside Hugo? Yes, Nick is on Hugo's right. Which one is Dan? Dan is between Sue and Anna.",
    "Hello. What's your name? I'm Tom. How do you spell it? T. O. M. And how old are you? I'm eight. Who is coming to the picnic with you? My friend Kim. That's K. I. M. How many cakes have you got? Ten. Great. Which bus are you taking? Bus number six.",
    ["Where is my book? It's on the shelf. Is the ball there too? No, the ball is under the chair.",
      "Did Ben draw a cat? No, he drew a duck. Look at its yellow feet!",
      "Would you like an apple, Kim? I'd like a banana, please.",
      "Put the book in your bag, please. Is my hat in there? No, the hat can stay here.",
      "Look at the toys. Is the train green? No, it's red. The kite is green."],
    "Look at the four balls along the top. Colour the one on the far left red. Colour the next one green. There is a ball lower down, near the middle. Colour it purple. Now look at the top again. The third ball from the left is orange. The ball below it and a little to the right is yellow.",
  ],
  reading: [
    [["These are ducks.", "cross", "eggs"], ["This is a kite.", "tick", "kite"], ["This is a hat.", "cross", "book"],
      ["This is a frog.", "tick", "frog"], ["This is an apple.", "cross", "banana"]].map(([prompt, answer, key]) =>
      ({ prompt, answer, config: { scene: image("starters", key) } })),
    textRows([["A boy has got a book.", "yes"], ["There is a tree in the picture.", "yes"], ["There are no children in the park.", "no"],
      ["There is a bike in the picture.", "yes"], ["It is night in the picture.", "no"]]),
    [["kite", "tkei"], ["apple", "pleap"], ["pencil", "clnepi"], ["duck", "ukdc"], ["hat", "tha"]].map(([answer, scrambled]) =>
      ({ prompt: "Look at the picture and make the word.", answer, config: { scene: image("starters", answer), letters: scrambled } })),
    gaps(["bag", "book", "apple", "bread", "kite"], { passage: picnicFacts, cards: cards("starters",
      ["bag", "book", "apple", "bread", "kite", "cat", "train", "eggs"]) }),
    textRows([["Who is carrying the red bag? The ___.", "girl"], ["What colour is the apple?", "red"],
      ["Which animal is on the chair? A ___.", "cat"], ["Where is the milk? On the ___.", "table"], ["Who is holding a book? The ___.", "girl"]]),
  ],
  speaking: [
    speech("Listen to your teacher and put the picnic things in the park.", "Ask the learner to point to the bike and to the tree. Then ask them to put the ball beside the boy with the book and the train next to the girl with the kite.",
      "Nghe tên vật, chọn thẻ rồi chọn một vị trí trên tranh."),
    speech("Tell your teacher what you can see in the park.", "Ask: What is the girl on the right doing? What has the boy by the tree got? Tell me about the day in the picture.",
      "Bắt đầu bằng ‘I can see …’ rồi thêm màu hoặc vị trí."),
    speech("Look at the picnic cards. Answer your teacher.", "Show each card. Ask: What is this? Do you eat apples at home? Tell me about a toy you have. Which two things would you take to the park?",
      "Gọi tên từng hình bằng một từ hoặc trả lời bằng câu ngắn."),
    speech("Talk about a day in the park.", "Ask: Where do you play? What do you take with you? Do you like playing with a ball? Use invented details in a demonstration.",
      "Thử ‘I take …’ hoặc ‘I play with …’."),
  ],
};

const marketStory = "Mei carried a (1) ___ to the school market to hold the things she bought. She wanted a (2) ___ to give to her sister because yellow is her favourite colour. First she found a (3) ___ with a long strap for her dad. Then she bought a warm (4) ___ for her mum. At the end, her brother played a tune on his (5) ___.";
const bikes = "Bike rides\n\nRiding a bike (1) ___ a good way to get to school. In our town, many children ride (2) ___ the river path. They wear helmets (3) ___ they want to protect their heads. You should (4) ___ slowly when other people are on the path. A short ride can feel (5) ___ than a long wait for a bus.";
const fairTale = [
  "Nina read about the school market on a notice by the library. On Sunday she went there with Leo. They wanted to find a present for their teacher, who likes taking pictures.",
  "Near a bench they saw a small red bag. Nina opened it and found a camera and a paper ticket inside. The ticket said ‘Photo Stall’. The friends carried the bag to the stall instead of leaving it on the bench.",
  "The woman at the stall thanked them. It was her bag. She offered them a free photo. The friends took the picture to school on Monday and put it on their teacher's desk.",
];
const movers: Edition = {
  title: "The school market",
  listening: [
    textRows([["Rosa", "6"], ["Ben", "4"], ["Oscar", "1"], ["Daisy", "3"], ["Lily", "2"]]),
    textRows([["Day", "Sunday"], ["Person in charge", "Green"], ["Number of children", "14", "fourteen"],
      ["Room", "7", "seven"], ["What to bring", "camera"]], { passage: "School market · Photo club booking" }),
    textRows([["What did Ali bring?", "G"], ["What did Bea bring?", "A"], ["What did Jo bring?", "D"],
      ["What did Max bring?", "H"], ["What did Sara bring?", "E"]]).map((row, i) => ({
      ...row, config: { lead: { value: ["Ali", "Bea", "Jo", "Max", "Sara"][i], image: image("movers", `portrait-${i + 1}`) } },
    })),
    illustratedChoices("movers", [
      ["What did Rosa use to carry the fruit?", ["bottle", "basket", "map"], 1], ["What did Ben buy for his cousin?", ["clock", "shoe", "scarf"], 0],
      ["Which animal did Nina see first?", ["bird", "rabbit", "fish"], 1], ["What did Dan leave on the bus?", ["helmet", "umbrella", "drum"], 2],
      ["What did Eva draw for the sign?", ["lemon", "flower", "sandwich"], 1],
    ]),
    textRows([["Colour instruction 1", "5:red"], ["Colour instruction 2", "2:purple"], ["Colour instruction 3", "3:yellow"],
      ["Write one word on the sign.", "market"], ["Colour instruction 5", "4:blue"]]),
  ],
  audio: [
    "Who's at the fair? Rosa is on the far right. Ben is the fourth person from the left, next to the middle. Which boy is Oscar? Oscar is at the far left. Where's Daisy? She's third from the left. So Lily is the person between Daisy and Oscar? Yes, that's her.",
    "Can I book a place for the photo club at the market? Certainly. Is it on Saturday? No, it's on Sunday. Ask for Mrs Green. G. R. E. E. N. How many children can come? Fourteen. We'll be in room seven. Do we have to bring anything? Yes, bring a camera if you have one.",
    "What did the children bring to the market? Ali brought his drum. Bea brought her warm scarf. Jo took a bottle full of water. Max cycled there and brought his helmet. And Sara? She brought a torch because she wanted to look under the stage.",
    ["Rosa, was your bag big enough for the fruit? I didn't use a bag. I put the fruit in my basket. The bottle was for water.",
      "Have you found a present for your cousin, Ben? Yes, I looked at a scarf and some shoes, but I bought a clock for her room.",
      "Did you see the fish first, Nina? No, I saw a rabbit near the gate. Then I looked up and saw a bird.",
      "Dan, where's your drum? I left it on the bus. My umbrella and helmet are at home.",
      "What will you draw for the sign, Eva? I started drawing a lemon but changed my mind. I drew a flower. The sandwich can go on the menu instead."],
    "Find the flower on the far right and colour it red. Next colour the drum purple. See the bag on the table? Make that yellow. Now write the word market on the sign. Market is M. A. R. K. E. T. Finally colour the helmet blue.",
  ],
  reading: [
    textRows([["You use this to take photographs.", "camera"], ["You can use this to see what time it is.", "clock"],
      ["You hit this to make music.", "drum"], ["You wear this round your neck when it is cold.", "scarf"],
      ["This helps you see in a dark room.", "torch"]]),
    choices([
      ["Daisy: What will you sell at the market?", ["Fruit and drinks.", "In our classroom.", "About an hour."], 0],
      ["Daisy: Have you made a sign?", ["It was at home.", "Not yet. Can you help me?", "I want two, please."], 1],
      ["Daisy: What colour shall we paint it?", ["No, I don't.", "My sister did.", "Let's use yellow."], 2],
      ["Daisy: Where did you put the paint?", ["Beside the window.", "Yesterday morning.", "It costs two pounds."], 0],
      ["Daisy: Are we going to need more paper?", ["I can see a pear.", "Yes, we need one more sheet.", "My brother said hello."], 1],
      ["Daisy: Will you bring the finished sign?", ["That was fun.", "We walked to the bus stop.", "Of course. I'll carry it carefully."], 2],
    ], "Daisy and Tom are getting ready for the school market."),
    [
      ...gaps(["basket", "lemon", "camera", "scarf", "drum"], { passage: marketStory,
        cards: cards("movers", ["basket", "lemon", "camera", "scarf", "drum", "clock", "map", "helmet"]), copyWord: true }),
      ...choices([["Choose the best title.", ["Mei at the school market", "How to make a drum", "A surprise bus ride"], 0]], marketStory),
    ],
    rules(choices([
      ["Choose and copy the word for gap 1.", ["are", "is", "be"], 1], ["Choose and copy the word for gap 2.", ["along", "inside", "above"], 0],
      ["Choose and copy the word for gap 3.", ["or", "until", "because"], 2], ["Choose and copy the word for gap 4.", ["ride", "rides", "riding"], 0],
      ["Choose and copy the word for gap 5.", ["quick", "quickest", "quicker"], 2],
    ], bikes, true), ["Cụm Riding a bike là chủ ngữ số ít nên đi với is.", "Along the river path diễn tả đi dọc theo lối ven sông.",
      "Because nêu lý do các bạn đội mũ bảo hiểm.", "Dùng động từ nguyên mẫu ride sau should.", "Có than sau ô trống nên dùng quicker."]),
    ([
      ["Nina first read the notice by the ___.", "library", 0], ["The friends went to the market on ___.", "Sunday", 0],
      ["The teacher likes taking ___.", "pictures", 0], ["The children found the bag near a ___.", "bench", 1],
      ["The ticket said ‘___’.", "Photo Stall", 1], ["The woman offered them a free ___.", "photo", 2],
      ["The friends put the picture on their teacher's ___.", "desk", 2],
    ] satisfies [string, string, number][]).map(([prompt, answer, i]) => ({ prompt, answer, config: { passage: fairTale[i] } })),
    [
      ...textRows([["The table is under the ___ of the stall.", "roof"], ["You can carry food in the ___ below the lemon.", "basket"],
        ["How many people are shown at the stall?", "two", "2", "two people"], ["What is next to the basket?", "lemon", "a lemon"]]),
      { prompt: "Write one complete sentence describing a person in the scene." },
      { prompt: "Write one complete sentence describing something beside the stall." },
    ],
  ],
  speaking: [
    speech("Compare the two pictures of the market stall.", "Ask what changed on the table, what the person on the left is wearing, what the people use to carry things, and what colour the roof is. Ask for one complete contrast for each.",
      "So sánh cùng một chi tiết trong hai tranh bằng ‘In this picture …, but …’."),
    speech("A present for the teacher · Listen, then tell the rest of the story.", "Begin: Leo sees a sign for the school market. He wants to go with Nina. Ask the learner to describe the red bag, how they return it and what they do after helping. Accept any story that fits the pictures.",
      "Kể theo thứ tự. Nói người bạn tìm thấy gì và đã làm gì với vật đó."),
    speech("Look at the groups of pictures and explain your choices.", "Ask for one different picture in each group. Possible answers: scarf is not food; umbrella is not an animal; camera is not something you wear; flower is not a device. Accept other clear, accurate groupings.",
      "Nói điểm chung của ba vật trước khi giải thích vật còn lại."),
    speech("Talk about a place you like visiting at the weekend.", "Ask: Where do you go at weekends? Who goes with you? What do you do there? What did you see last time? Use invented details for a public demo.",
      "Thêm một lý do, ví dụ ‘I like going there because …’."),
  ],
};

const nightWalk = "On Friday, Asha planned to look for small animals on a (1) ___ near the coast. Her brother put a (2) ___ in his backpack so they could see after dark. Just before they left, it (3) ___ to rain. They waited in a (4) ___ by the gate until it stopped. Asha was (5) ___ when she finally saw a tiny owl.";
const caves = "Caves\n\nCaves (1) ___ in different ways. Some form when water travels (2) ___ soft rock for a long time. The water (3) ___ small spaces in the rock. After many years, the spaces are (4) ___ enough for a person to enter. In some caves, drops of water fall from the roof (5) ___ the floor. Minerals in the drops build up very (6) ___. A bat can find its way (7) ___ the dark by using sound. Visitors must (8) ___ a guide in some caves. Ask about the rules (9) ___ you arrive. Never touch the walls with wet hands because they can (10) ___ easily damaged.";
const lighthouseStory = "A different view\n\nWhen Zed and Lila arrived at the lighthouse on Thursday, the guide was showing a group around the engine room. The friends waited by the ticket desk and looked through some old photographs. Lila saw one of a keeper with a bright blue bicycle. She wanted to find the same spot from the photo and take a new picture. Zed asked the guide where it was. The guide pointed to a path beside the stone wall. When the friends reached the end, Lila could see the lighthouse, the sea and a small white boat. She chose to draw the scene because her camera battery had run out. Their teacher put the drawing on the classroom wall the next morning.";
const tripLetter = "Hi Dev,\n\nOur class stayed (1) ___ a small hostel on Friday. We went (2) ___ a walk after breakfast. It was raining, (3) ___ we wore our raincoats. I took an umbrella (4) ___ I could share with Ella. What (5) ___ you do last weekend?\n\nSee you soon,\nRen";
const flyers: Edition = {
  title: "Exploring the coast",
  listening: [
    textRows([["Tess", "6"], ["Theo", "4"], ["Pia", "1"], ["Milo", "5"], ["Eve", "2"]]),
    textRows([["Meeting place", "lighthouse"], ["Guide's surname", "Brown"], ["Time", "11:45", "11.45", "quarter to twelve"],
      ["Number of groups", "4", "four"], ["Thing to bring", "notebook"]], { passage: "Coastal Discovery Club · Lighthouse walk" }),
    textRows([["What did Jade pack for the trip?", "F"], ["What did Felix pack for the trip?", "C"], ["What did Sam pack for the trip?", "A"],
      ["What did Esme pack for the trip?", "H"], ["What did Tom pack for the trip?", "B"]]).map((row, i) => ({
      ...row, config: { lead: { value: ["Jade", "Felix", "Sam", "Esme", "Tom"][i], image: image("flyers", `portrait-${i + 1}`) } },
    })),
    illustratedChoices("flyers", [
      ["What did Anna borrow from her friend?", ["compass", "raincoat", "notebook"], 1], ["What did the group see from the hill?", ["boat", "lighthouse", "kite"], 0],
      ["What did Dev buy at the shop?", ["shell", "whistle", "binoculars"], 1], ["What goes in the front of Ella's bag?", ["flashlight", "gloves", "flask"], 2],
      ["What did Nina drop during the walk?", ["rope", "compass", "umbrella"], 1],
    ]),
    textRows([["Colour the object in instruction 1.", "1:green"], ["Write one word on the left sign.", "tours"],
      ["Colour the object in instruction 3.", "2:blue"], ["Colour the object in instruction 4.", "3:red"],
      ["Write one word on the right sign.", "maps"]]),
  ],
  audio: [
    "Can you help me find the children in this picture? Yes. Tess is on the far right. Theo is the fourth person from the left. Is Pia the one at the far left? Yes. Milo is between Theo and Tess. Eve is next to Pia, on her right.",
    "Could you tell me about tomorrow's walk? Meet by the lighthouse at a quarter to twelve. Who's our guide? Mr Brown. That's B. R. O. W. N. Will we all walk together? No, there are four groups. What do we need to bring? Bring a notebook to write down what you see.",
    "What have the explorers packed? Jade filled a flask before leaving home. Felix brought some gloves because it was cold. Sam had a small suitcase instead of a backpack. Esme took her lantern for the dark part of the walk. Tom borrowed a compass from his uncle.",
    ["What did you borrow for the walk, Anna? I already had a compass and a notebook. My friend lent me a raincoat because the forecast said it might rain.",
      "Was there a good view from the hill? Yes, we could see a boat in the harbour. We couldn't see the lighthouse from there, and there were no kites.",
      "Did you buy a shell at the shop, Dev? No. I wanted some binoculars but they were too expensive. I bought a whistle instead.",
      "What should I put in the front of my bag? Leave your gloves and flashlight in the main pocket, Ella. Pack the flask in front so you can find your water easily.",
      "Did you find everything after the walk, Nina? I still have the rope and umbrella, but I dropped my compass on the path. I'll go back and look for it."],
    "Find the flag beside the hut and colour it green. Write tours on the sign on the left. Tours is T. O. U. R. S. Colour the flask blue, then make the lantern red. Now write maps on the sign on the right. That's M. A. P. S.",
  ],
  reading: [
    textRows([
      ["You use this to make something far away look closer when you look through it.", "binoculars"],
      ["A person can sleep in this cloth shelter when camping.", "tent"],
      ["This keeps you dry when you hold it over your head in the rain.", "umbrella"],
      ["This person repairs machines and engines.", "mechanic"],
      ["A shop sells this every week or month. It has articles and pictures.", "magazine"],
      ["A ship can follow the bright light from this building.", "lighthouse"],
      ["You use this to put a letter inside before you send it.", "envelope"],
      ["You can look up the spelling of words in this book.", "dictionary"],
      ["A person traveling on a bus without driving it is this.", "passenger"],
      ["You use this to check the temperature of your room.", "thermometer"],
    ], { wordBank: ["binoculars", "tent", "umbrella", "mechanic", "magazine", "lighthouse", "envelope", "dictionary", "passenger",
      "thermometer", "compass", "suitcase", "calendar", "photographer", "platform"] }),
    textRows([
      ["Guide: What would you like to do after visiting the lighthouse?", "E"], ["Guide: That sounds good. Do you have a map?", "B"],
      ["Guide: I can give you another one. When does your bus leave?", "G"], ["Guide: Then you have more than an hour. Have you got a coat?", "A"],
      ["Guide: Excellent. Shall I show you where the path begins?", "D"],
    ], { responses: ["Yes, it's in my bag.", "I left mine at the hotel.", "I went by bike yesterday.", "Please do. That would help.",
      "I'd like to walk down to the beach.", "That one is my sister's.", "At half past three.", "There are six of us."] }),
    [
      ...gaps(["trail", "torch", "started", "shelter", "delighted"], { passage: nightWalk,
        wordBank: ["trail", "torch", "started", "shelter", "delighted", "finished", "umbrella", "tired"] }),
      { prompt: "Which title fits the whole story best?", answer: "An owl after the rain", config: { passage: nightWalk, wordBank: undefined,
        choices: ["An owl after the rain", "The bus goes home", "Learning to swim"] } },
    ],
    rules(choices([
      ["Choose and copy the word for gap 1.", ["forms", "form", "forming"], 1], ["Choose and copy the word for gap 2.", ["during", "since", "through"], 2],
      ["Choose and copy the word for gap 3.", ["makes", "make", "making"], 0], ["Choose and copy the word for gap 4.", ["biggest", "big", "bigger"], 1],
      ["Choose and copy the word for gap 5.", ["to", "of", "through"], 0], ["Choose and copy the word for gap 6.", ["slow", "slowness", "slowly"], 2],
      ["Choose and copy the word for gap 7.", ["since", "in", "over"], 1], ["Choose and copy the word for gap 8.", ["follow", "follows", "following"], 0],
      ["Choose and copy the word for gap 9.", ["than", "before", "so"], 1], ["Choose and copy the word for gap 10.", ["are", "been", "be"], 2],
    ], caves, true), ["Caves là danh từ số nhiều, dùng form.", "Through diễn tả nước đi xuyên qua lớp đá.", "The water là danh từ không đếm được và đi với makes.",
      "Dùng tính từ big trước enough.", "Cặp from … to … chỉ đường đi từ mái xuống sàn.", "Slowly là trạng từ bổ nghĩa cho build up.",
      "In the dark diễn tả trong bóng tối.", "Dùng động từ nguyên mẫu follow sau must.", "Before đặt quy tắc theo trình tự thời gian trước khi đến.",
      "Can be damaged là cấu trúc bị động với can."]),
    textRows([["The friends arrived at the lighthouse on ___.", "Thursday"], ["The guide was showing people the ___.", "engine room"],
      ["Lila saw a bright blue ___ in an old picture.", "bicycle", "bike"], ["The path was beside the ___.", "stone wall", "wall"],
      ["Lila saw a small white ___ on the water.", "boat"], ["Lila could not take a photo because the camera ___ had run out.", "battery"],
      ["Their teacher put the drawing on the ___.", "classroom wall", "wall"]], { passage: lighthouseStory }),
    rules(gaps(["in", "for", "so", "that", "did"], { passage: tripLetter }, "Write one word for gap").map((row, i) =>
      ({ ...row, alternatives: i === 0 ? ["at"] : i === 3 ? ["which"] : undefined })),
    ["Stay in hoặc stay at đều có thể chỉ nơi ở.", "Go for a walk là cụm từ thường dùng.", "So nối việc mặc áo mưa với lý do trời mưa.",
      "That hoặc which nối umbrella với mệnh đề mô tả chiếc ô.", "Did đi với động từ do ở câu hỏi quá khứ."]),
    [{ prompt: "Write a story of at least 20 words. Use the three pictures to explain how the day changed.",
      config: { open: true, visuals: [1, 2, 3].map(i => image("flyers", `v18-day-${i}`)),
        teacher: "Check that the child refers to the outdoor picture, the rain, and the indoor picture. Accept invented names and details that fit the illustrations." } }],
  ],
  speaking: [
    speech("Compare these two pictures of the discovery centre.", "Ask for four differences. Ask the learner to locate a difference on the left, the right, on the table, and above the people. Accept the roof, clothing, notebook versus compass, or binoculars versus lantern.",
      "Nói cả hai chi tiết của mỗi điểm khác nhau bằng câu đầy đủ."),
    speech("Ask and answer questions about two activities near the harbour.", "Ask about the Lantern Walk: day, time, meeting place, what to bring and length. Invite questions about the Harbour Sketch Tour. Answer: Wednesday, at quarter to three, by the ticket desk, a pencil, and 35 minutes.",
      "Dùng ‘Where do we meet?’ cho địa điểm và ‘How long does it take?’ cho thời lượng.", {
        exchange: {
          learner: { value: "Lantern Walk", image: image("flyers", "lantern") },
          examiner: { value: "Harbour Sketch Tour", image: image("flyers", "notebook") },
          rows: [
            { label: "Day", value: "Friday" }, { label: "Start time", value: "6:30 p.m." }, { label: "Meeting place", value: "By the old bridge" },
            { label: "What to bring", value: "A torch" }, { label: "Length", value: "50 minutes" },
          ],
        },
      }),
    speech("A rainy walk · Listen to the opening and tell the rest of the story.", "Start: Asha and Ren are walking to a garden to draw the flowers. Show all four pictures. Ask the learner to continue: it starts raining, they look at the flowers from inside, and they finish their drawing when the rain stops.",
      "Dùng từ nối để kể em thấy điều gì thay đổi trong từng tranh.", {
        visuals: [1, 2, 3, 4].map(i => image("flyers", `v18-day-${i}`)),
      }),
    speech("Tell your teacher about an outdoor activity you enjoy.", "Ask about an activity, who goes with the learner, what they take, and what would happen if it rained. Give time to respond, and use invented personal details in demonstrations.",
      "Mở rộng câu trả lời bằng nơi chốn, thời gian hoặc một lý do."),
  ],
};

export const cambridgeSecondEditions: Record<CambridgeLevel, Edition> = { starters, movers, flyers };
