"""Render the fixed V2.1B audition set. This script never rewrites lesson audio."""

import argparse
import hashlib
import io
import json
from pathlib import Path
import subprocess
import time

import imageio_ffmpeg
from kokoro_onnx import Kokoro
import numpy as np
import onnxruntime
import soundfile

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "lib" / "voice-lab-samples.json"
OUTPUT = ROOT / "public" / "audio" / "voice-lab" / "v21b"
ASSETS = {
    "kokoro-v1.0.int8.onnx": "6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
ESPEAK = """
import { pathToFileURL } from "node:url";
const [modulePath, lang, text] = process.argv.slice(1);
const { default: synthesize } = await import(pathToFileURL(modulePath).href);
const engine = await synthesize({ arguments: ["-b=1", "-s", "148", "-w", "clip.wav", "-v", lang, text] });
process.stdout.write(Buffer.from(engine.FS.readFile("clip.wav")));
"""


def baseline(module, lang, text):
    wav = subprocess.run(
        ["node", "--input-type=module", "-e", ESPEAK, str(module), lang, text],
        capture_output=True,
        check=True,
    ).stdout
    return soundfile.read(io.BytesIO(wav), dtype="float32")


def combine_segments(parts):
    rate = parts[0][1]
    samples = []
    for audio, sample_rate in parts:
        if sample_rate != rate or audio.ndim != 1 or not np.isfinite(audio).all() or np.max(np.abs(audio)) < .001:
            raise ValueError("Empty or invalid speech segment")
        if samples:
            samples.append(np.zeros(round(.35 * rate), dtype=np.float32))
        samples.append(audio)
    return np.concatenate(samples), rate


def encode(parts, dest, narrator, gaps=None, legacy_rate=22050):
    audio, rate = combine_segments(parts) if gaps is None else (np.concatenate([
        segment for (clip, rate), pause in zip(parts, gaps, strict=True)
        for segment in (clip, np.zeros(round(pause * rate), dtype=np.float32))
    ]), parts[0][1])
    buffer = io.BytesIO()
    soundfile.write(buffer, audio, rate, format="WAV", subtype="PCM_16")
    tmp = dest.with_suffix(".tmp")
    try:
        wav = dest.suffix == ".wav"
        subprocess.run(
            [imageio_ffmpeg.get_ffmpeg_exe(), "-nostdin", "-v", "error", "-y",
             "-i", "pipe:0", "-af", "loudnorm=I=-23:TP=-3.5:LRA=7",
             "-ac", "1", "-ar", str(legacy_rate if wav else 24000),
             *(["-c:a", "pcm_s16le", "-map_metadata", "-1", "-fflags", "+bitexact"] if wav else
               ["-c:a", "libmp3lame", "-b:a", "48k", "-metadata", f"artist={narrator}"]),
             "-f", "wav" if wav else "mp3", str(tmp)],
            input=buffer.getvalue(),
            check=True,
        )
        tmp.replace(dest)
    finally:
        tmp.unlink(missing_ok=True)
    return len(audio) / rate


def load_model(directory):
    for name, expected in ASSETS.items():
        with (directory / name).open("rb") as source:
            if hashlib.file_digest(source, "sha256").hexdigest() != expected:
                raise ValueError(f"Model checksum mismatch: {name}")

    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 2
    session = onnxruntime.InferenceSession(str(directory / "kokoro-v1.0.int8.onnx"),
                                          sess_options=options, providers=["CPUExecutionProvider"])
    return Kokoro.from_session(session, str(directory / "voices-v1.0.bin"))


def render(args):
    model = load_model(args.assets)
    manifest = json.loads(DATA.read_text(encoding="utf-8"))
    OUTPUT.mkdir(parents=True, exist_ok=True)
    results = []
    for accent, voices in manifest["voices"].items():
        lang = "en-gb" if accent == "uk" else "en-us"
        for sample in manifest["cases"]:
            case = sample["id"]
            if "espeak" in sample:
                originals = [f"[[{phone}]]" for phone in sample["espeak"]]
            else:
                originals = sample["text"]
            output = OUTPUT / f"{case}-espeak-{accent}.mp3"
            encode([baseline(args.espeak.resolve(), lang, text) for text in originals], output, "eSpeak NG")

            phones = sample.get("kokoro", {}).get(accent) or sample.get("phonemes")
            texts = phones or sample["text"]
            if len(texts) != len(sample["text"]):
                raise ValueError(f"Speech segment count does not match: {case}")
            for gender, voice in voices.items():
                other = voices["male" if gender == "female" else "female"]["id"]
                start = time.perf_counter()
                parts = [
                    model.create(text, voice["id"] if not sample.get("dialogue") or index % 2 == 0 else other,
                                 lang=lang, is_phonemes=phones is not None, trim="phonemes" not in sample)
                    for index, text in enumerate(texts)
                ]
                output = OUTPUT / f"{case}-{voice['id']}.mp3"
                duration = encode(parts, output, f"Kokoro v1.0 ({voice['id']})")
                results.append({"clip": output.name, "duration": round(duration, 3),
                                "wall_seconds": round(time.perf_counter() - start, 3), "bytes": output.stat().st_size})
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assets", required=True, type=Path, help="Folder containing pinned Kokoro ONNX assets")
    parser.add_argument("--espeak", required=True, type=Path, help="Path to espeak-ng 1.0.2 WASM dist/espeak-ng.js")
    render(parser.parse_args())
