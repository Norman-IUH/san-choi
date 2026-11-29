"""Draw the original four-frame garden story for Flyers' second practice set."""

from pathlib import Path

from PIL import Image, ImageDraw


def learner(draw, x, y, coat, hair, seated=False):
    draw.ellipse((x - 28, y - 74, x + 28, y - 18), fill=hair)
    draw.ellipse((x - 24, y - 64, x + 24, y - 19), fill="#eab68e")
    draw.ellipse((x + 7, y - 48, x + 12, y - 43), fill="#302034")
    draw.rounded_rectangle((x - 34, y - 22, x + 34, y + 65), 19, fill=coat)
    if seated:
        draw.line((x, y + 45, x + 47, y + 47, x + 48, y + 92), fill="#26374a", width=20)
    else:
        draw.line((x - 14, y + 56, x - 19, y + 113), fill="#26374a", width=18)
        draw.line((x + 15, y + 56, x + 23, y + 113), fill="#26374a", width=18)
    draw.line((x + 25, y - 7, x + 53, y + 22), fill=coat, width=16)


def flowers(draw, x, y):
    for offset, height, colour in [(-28, 56, "#e35e77"), (0, 83, "#e9a932"), (32, 66, "#9f68d0")]:
        stem = x + offset
        draw.line((stem, y, stem, y - height), fill="#308461", width=6)
        draw.ellipse((stem - 17, y - height - 15, stem + 17, y - height + 17), fill=colour)
        draw.ellipse((stem - 5, y - height - 3, stem + 5, y - height + 8), fill="#fff3aa")


def garden(draw, rain=False):
    draw.rectangle((0, 0, 960, 540), fill="#b5cdde" if rain else "#bce7ec")
    draw.ellipse((-160, 305, 1130, 690), fill="#78b289" if rain else "#86c581")
    draw.polygon([(340, 540), (680, 540), (625, 370), (522, 370)], fill="#e4c3a1")
    draw.rounded_rectangle((630, 170, 865, 389), 18, fill="#fff3db", outline="#51566a", width=6)
    draw.polygon([(599, 175), (751, 80), (890, 175)], fill="#3d7f83")
    draw.rounded_rectangle((706, 216, 798, 388), 6, fill="#6e7a8f")
    flowers(draw, 134, 442)
    flowers(draw, 800, 480)
    if rain:
        for x in range(12, 940, 42):
            for y in range(15 + x % 47, 410, 69):
                draw.line((x, y, x - 9, y + 22), fill="#6d91b7", width=3)
    else:
        draw.ellipse((95, 64, 171, 140), fill="#ffd267")


def notebook(draw, center, y, finished=False):
    draw.rounded_rectangle((center - 30, y - 18, center + 31, y + 25), 4, fill="#fffdfa", outline="#51566a", width=3)
    draw.line((center, y - 16, center, y + 22), fill="#b2a8a0", width=2)
    if finished:
        draw.line((center + 14, y + 12, center + 14, y - 8), fill="#308461", width=3)
        draw.ellipse((center + 6, y - 15, center + 22, y + 1), fill="#e35e77")


root = Path(__file__).resolve().parents[1] / "public" / "illustrations" / "flyers"
for panel in range(1, 5):
    frame = Image.new("RGB", (960, 540))
    draw = ImageDraw.Draw(frame)
    if panel in (1, 2):
        garden(draw, panel == 2)
        learner(draw, 407, 303, "#be5c6d", "#453143")
        learner(draw, 502, 321, "#316986", "#684538")
        notebook(draw, 457, 333)
        if panel == 2:
            draw.chord((349, 171, 575, 295), 180, 360, fill="#ffda73", outline="#60506b", width=4)
            draw.line((462, 232, 462, 319), fill="#60506b", width=5)
    else:
        draw.rectangle((0, 0, 960, 540), fill="#fff1db")
        draw.rectangle((0, 386, 960, 540), fill="#dbb18c")
        draw.rounded_rectangle((119, 52, 841, 298), 18, fill="#b4cfde" if panel == 3 else "#bce7ec", outline="#527b85", width=8)
        draw.rectangle((126, 207, 834, 290), fill="#87ba7e")
        for x in (247, 460, 718):
            flowers(draw, x, 267)
        draw.line((480, 58, 480, 291), fill="#527b85", width=8)
        if panel == 3:
            for x in range(147, 829, 42):
                draw.line((x, 84, x - 13, 122), fill="#6d91b7", width=3)
                draw.line((x, 133, x - 13, 172), fill="#6d91b7", width=3)
        else:
            draw.ellipse((697, 76, 752, 131), fill="#ffd267")
        learner(draw, 327, 354, "#be5c6d", "#453143", seated=True)
        learner(draw, 540, 354, "#316986", "#684538", seated=True)
        draw.rounded_rectangle((262, 416, 671, 466), 14, fill="#af724e")
        notebook(draw, 468, 415, panel == 4)
        if panel == 4:
            draw.line((506, 432, 554, 403), fill="#e39429", width=7)
    frame.save(root / f"v18-day-{panel}.webp", quality=86)
