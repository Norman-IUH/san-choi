"""Render checked-in English speech to an isolated directory before copying it to public."""

import argparse
import json
from pathlib import Path
import re
import runpy
import subprocess

import numpy as np
import soundfile

helpers = runpy.run_path(str(Path(__file__).with_name("voice-lab-render.py")))
ROOT = helpers["ROOT"]
PHONES = {"m": "m", "s": "s", "f": "f", "k": "k", "a": "æ", "t": "t", "I": "ɪ", "S": "ʃ"}
ONSET_CROPS = {"m": ("moon", 255, 332), "s": ("sun", 236, 335), "f": ("fish", 214, 305),
               "ʃ": ("ship", 250, 335), "k": ("cat", 222, 306), "t": ("tea", 223, 313)}
STRESS = {
    "en-gb": {"thirteen": "θˌɜːtˈiːn", "fourteen": "fˌɔːtˈiːn", "fifteen": "fˌɪftˈiːn", "sixteen": "sˌɪkstˈiːn"},
    "en-us": {"thirteen": "θˌɜːɹtˈiːn", "fourteen": "fˌɔːɹtˈiːn", "fifteen": "fˌɪftˈiːn", "sixteen": "sˌɪkstˈiːn"},
}


def phonemes(model, text, lang):
    phones = model.tokenizer.phonemize(text, lang)
    for number, pronunciation in STRESS[lang].items():
        if not re.search(rf"\b{number}\b", text, re.I):
            continue
        isolated = model.tokenizer.phonemize(number, lang)
        pattern = re.escape(re.sub(r"[ˈˌ]", "", isolated))
        pattern = "[ˈˌ]?".join(pattern)
        phones = re.sub(pattern, pronunciation, phones)
        if pronunciation not in phones:
            raise ValueError(f"Missing number stress override: {number} in {text}")
    if text == "Our teacher read us a story.":
        phones = re.sub(r"ɹ[ˈˌ]?iː?d", "ɹˈɛd", phones)
        assert "ɹˈɛd" in phones
    if text == "Close the door when you leave.":
        phones = re.sub(r"(klˈ[əo][ʊ])s", r"\1z", phones)
        assert re.search(r"klˈ[əo]ʊz", phones)
    if "use a bag" in text:
        phones = re.sub(r"(jˈ?uː)s", r"\1z", phones)
        assert re.search(r"jˈ?uːz", phones)
    return phones


def segments(job):
    if "turns" in job:
        return [(line, index % 2, .35 if index + 1 < len(job["turns"]) else 0)
                for index, line in enumerate(job["turns"])]
    text = job["text"]
    if job.get("cambridge") == "original":
        starter = job["path"].startswith("/audio/starters/")
        pause = .78 if starter else 7 if job["path"].endswith("/l5.wav") else 4
        groups = text.split("\n\n")
        if starter and len(groups) > 1:
            groups = ["\n".join(groups[i:i+2]) for i in range(0, len(groups), 2)]
        female_reply = (starter and job["path"].endswith("/l2.wav")) or (
            len(groups) == 1 and re.search(r"\b(Mia|Zoe|Lily|Anna|Emma|Eva|Sara)\b", groups[0].splitlines()[0]))
        return [(line, (index + bool(female_reply)) % 2 if group_index or len(groups) == 1 or starter else 0,
                 pause if index + 1 == len(group.splitlines()) else .36 if starter else .48)
                for group_index, group in enumerate(groups) for index, line in enumerate(group.splitlines())]
    if job.get("cambridge") == "second":
        spelling = re.sub(r"\b(?:[A-Z]\. ){1,}[A-Z]\.", lambda match: match[0][:-1].replace(".", "·") + ".", text)
        sentences = [sentence.replace("·", ".") for sentence in re.split(r"(?<=[.!?]) +", spelling)]
        assert " ".join(sentences) == text
        # These parts are spoken instructions and lists, with one narrator.
        part = re.search(r"/l(\d)", job["path"])[1]
        stars = "/starters/" in job["path"]
        if (stars and part == "4") or (not stars and part in {"3", "5"}):
            return [(line, 0, .95) for line in sentences]
        if part == ("3" if stars else "4"):
            respondent = int(not re.search(r"\b(Kim|Rosa|Nina|Eva|Anna|Ella)\b", sentences[0]))
        else:
            respondent = 1
        turns = []
        male = 1 - respondent
        for line in sentences:
            question = line.endswith("?")
            if question:
                male = 1 - respondent
            turns.append((line, male, .42 if question else 1.1))
            if question:
                male = respondent
        return turns
    if text.startswith("[["):
        phones = [PHONES[code] for code in re.findall(r"\[\[([^\]]+)\]\]", text)]
        return [(f"/{phone}/", 0, .5 if index + 1 < len(phones) else .12) for index, phone in enumerate(phones)]
    return [(text, 0, .08)]


def isolated_sound(model, phone, voice, lang):
    if phone not in ONSET_CROPS:
        return model.create(phone, voice, lang=lang, is_phonemes=True)
    assert (voice, lang) == ("bf_emma", "en-gb")
    # Isolated consonants can acquire a voiced vowel. Use Emma's measured word-onset windows.
    word, start, end = ONSET_CROPS[phone]
    source, rate = model.create(word, voice, lang=lang, trim=False)
    clip = source[round(start * rate / 1000):round(end * rate / 1000)].copy()
    fade = round(.004 * rate)
    clip[:fade] *= np.linspace(0, 1, fade)
    clip[-fade:] *= np.linspace(1, 0, fade)
    return np.pad(clip, (round(.035 * rate), round(.045 * rate))), rate


def render(args):
    jobs = json.loads(subprocess.check_output(["node", "scripts/bundled-audio-jobs.mjs"], cwd=ROOT))
    approved = json.loads(helpers["DATA"].read_text(encoding="utf-8"))["voices"]
    model = helpers["load_model"](args.assets)
    created = 0
    for job in jobs:
        path = job["path"].lstrip("/")
        if not re.search(args.match, path):
            continue
        destination = args.output / path
        if destination.is_file():
            continue
        destination.parent.mkdir(parents=True, exist_ok=True)
        lang = "en-gb" if job["accent"] == "uk" else "en-us"
        voices = approved[job["accent"]]
        parts, pauses = [], []
        for line, male, pause in segments(job):
            isolated = line.startswith("/") and line.endswith("/")
            speaker = voices["male" if male else "female"]["id"]
            if isolated:
                audio, rate = isolated_sound(model, line[1:-1], speaker, lang)
            else:
                audio, rate = model.create(phonemes(model, line, lang), speaker, lang=lang, is_phonemes=True,
                                           speed=.92 if job.get("cambridge") else 1)
            if audio.ndim != 1 or not len(audio) or not np.isfinite(audio).all() or np.max(np.abs(audio)) < .001:
                raise ValueError(f"Empty or invalid speech: {path}, {line}")
            parts.append((audio, rate))
            pauses.append(pause)
        source = ROOT / "public" / path
        legacy_rate = soundfile.info(source).samplerate if destination.suffix == ".wav" else 24000
        helpers["encode"](parts, destination, "San Choi (Kokoro v1.0)", pauses, legacy_rate)
        created += 1
        if created % 100 == 0:
            print(f"Rendered {created} files", flush=True)
    print(f"Rendered {created} files to {args.output}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assets", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--match", default=".", help="Regular expression selecting tracked audio paths")
    render(parser.parse_args())
