"""Draw three original transport cards for the picture dictionary."""

from pathlib import Path

from PIL import Image, ImageDraw


root = Path(__file__).resolve().parents[1] / "public" / "illustrations" / "movers"

for word in ("bicycle", "tram", "ticket"):
    scene = Image.new("RGB", (520, 320), "#e4f1f2")
    hand = ImageDraw.Draw(scene)
    hand.ellipse((42, 257, 487, 285), fill="#cbdcdb")
    if word == "bicycle":
        for x in (140, 380):
            hand.ellipse((x - 65, 130, x + 65, 260), outline="#29485a", width=14)
            hand.line((x, 140, x, 250), fill="#90acb3", width=3)
            hand.line((x - 55, 195, x + 55, 195), fill="#90acb3", width=3)
        hand.line((140, 195, 218, 104, 269, 196, 140, 195), fill="#df7870", width=13, joint="curve")
        hand.line((219, 105, 326, 108, 269, 195), fill="#df7870", width=13)
        hand.line((379, 195, 324, 70, 352, 66), fill="#29485a", width=10)
        hand.rounded_rectangle((191, 90, 237, 106), 7, fill="#29485a")
    elif word == "tram":
        hand.line((52, 263, 469, 263), fill="#29485a", width=6)
        hand.line((56, 278, 467, 278), fill="#8e9a9d", width=5)
        hand.line((252, 100, 291, 54, 402, 54), fill="#29485a", width=5)
        hand.line((49, 49, 471, 49), fill="#607680", width=4)
        hand.rounded_rectangle((69, 100, 447, 237), 26, fill="#e8b753", outline="#29485a", width=6)
        for x in (91, 162, 308, 377):
            hand.rounded_rectangle((x, 124, x + 48, 174), 5, fill="#a6dbeb", outline="#29485a", width=4)
        hand.rectangle((230, 121, 290, 233), fill="#f7d585", outline="#29485a", width=4)
        hand.line((260, 122, 260, 231), fill="#29485a", width=4)
        for x in (139, 373):
            hand.ellipse((x - 17, 224, x + 17, 257), fill="#29485a")
    else:
        hand.rounded_rectangle((79, 91, 441, 237), 19, fill="#f1c269", outline="#5a4964", width=5)
        hand.ellipse((59, 145, 99, 186), fill="#e4f1f2")
        hand.ellipse((420, 145, 460, 186), fill="#e4f1f2")
        for y in range(111, 229, 16):
            hand.line((346, y, 346, y + 9), fill="#5a4964", width=4)
        hand.rounded_rectangle((137, 121, 274, 170), 8, fill="#5a4964")
        hand.rectangle((149, 130, 261, 151), fill="#b5e2eb")
        hand.ellipse((156, 161, 174, 179), fill="#5a4964")
        hand.ellipse((235, 161, 253, 179), fill="#5a4964")
        for x in range(380, 416, 7):
            hand.line((x, 112, x, 219), fill="#5a4964", width=2)
    scene.save(root / f"v18-{word}.webp", quality=86)
