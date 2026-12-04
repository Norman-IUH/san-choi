"""Verify a staged Kokoro batch against the existing bundled media before replacing it."""

import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
import runpy
import struct
import subprocess

import numpy as np
import soundfile

renderer = runpy.run_path(str(Path(__file__).with_name("bundled-audio-render.py")))
ROOT = renderer["ROOT"]


def quiet_gaps(audio, rate):
    frame = rate // 100
    amplitude = np.max(np.abs(audio[:len(audio) // frame * frame]).reshape(-1, frame), axis=1)
    bounds = np.flatnonzero(np.diff(np.r_[False, amplitude < .002, False]))
    return sorted((bounds[1::2] - bounds[::2]) * frame / rate, reverse=True)


def check_isolated(job, audio, rate):
    frame = rate // 200
    amplitude = np.max(np.abs(audio[:len(audio) // frame * frame]).reshape(-1, frame), axis=1)
    active = np.flatnonzero(amplitude > .005)
    chunks = np.split(active, np.flatnonzero(np.diff(active) > 55) + 1)
    phones = re.findall(r"\[\[([^\]]+)\]\]", job["text"])
    for phone, chunk in zip(phones, chunks, strict=True):
        segment = audio[chunk[0] * frame:(chunk[-1] + 1) * frame]
        assert len(segment) >= .05 * rate, (job["path"], phone)
        if phone in {"k", "t", "s", "f", "S"}:
            window = np.hanning(frame * 8)
            for offset in range(0, len(segment) - len(window), frame):
                wave = segment[offset:offset + len(window)] * window
                autocorr = np.correlate(wave, wave, "full")[len(window) - 1:]
                assert np.max(autocorr[68:280]) < .7 * autocorr[0], (job["path"], phone)


def check(output):
    jobs = json.loads(subprocess.check_output(["node", "scripts/bundled-audio-jobs.mjs"], cwd=ROOT))
    expected = {job["path"].lstrip("/") for job in jobs}
    assert {file.relative_to(output).as_posix() for file in output.rglob("*") if file.suffix in {".mp3", ".wav"}} == expected
    totals = defaultdict(lambda: [0, 0, 0])
    mock_speech = defaultdict(float)
    for job in jobs:
        path = job["path"].lstrip("/")
        baseline = ROOT / "public" / path
        rendered = output / path
        old, new = soundfile.info(baseline), soundfile.info(rendered)
        assert new.channels == 1 and new.format == old.format, path
        if rendered.suffix == ".wav":
            assert new.samplerate == old.samplerate and new.subtype == old.subtype, path
            with rendered.open("rb") as stream:
                header = stream.read(44)
            assert header[36:40] == b"data" and struct.unpack_from("<I", header, 40)[0] == rendered.stat().st_size - 44, path
        else:
            assert new.samplerate == 24000, path
        audio, rate = soundfile.read(rendered, dtype="float32")
        assert .12 <= new.duration and np.isfinite(audio).all() and .02 < np.max(np.abs(audio)) < .9, path
        if job.get("cambridge"):
            level = path.split("/")[1]
            if path != "audio/flyers/l1.mp3":
                mock_speech[level, job["cambridge"]] += 2 * new.duration
            planned = sorted([pause for _, _, pause in renderer["segments"](job) if pause >= .75], reverse=True)
            measured = quiet_gaps(audio, rate)
            assert len(measured) >= len(planned) and all(found >= target - .08 for found, target in zip(measured, planned)), path
        if re.search(r"/phonics/blending-", path):
            assert sum(.46 <= gap < 1 for gap in quiet_gaps(audio, rate)) >= 2, path
        if job.get("text", "").startswith("[["):
            check_isolated(job, audio, rate)
        stats = totals[path.split("/")[1]]
        stats[0] += 1
        stats[1] += rendered.stat().st_size
        stats[2] += new.duration
    for (level, edition), seconds in sorted(mock_speech.items()):
        budget = 1500 if level == "flyers" else 1200
        assert seconds < budget, (level, edition, seconds, budget)
        print(f"{level}/{edition}: two plays {seconds:.1f}s / {budget}s timed session")
    for name, (count, size, duration) in totals.items():
        print(f"{name}: {count} files, {size} bytes, {duration:.1f}s")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    check(parser.parse_args().output)
