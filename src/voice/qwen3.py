# /// script
# requires-python = ">=3.10"
# dependencies = ["mlx-audio"]
# ///
"""Qwen3-TTS on Apple Silicon (MLX). Reads the text on stdin, writes a 16-bit wav.

The voice comes from a description, not from a real person. The first run designs the voice
once with the VoiceDesign model and saves a short reference clip. Every later line is spoken by
the Base model from that clip, so all scenes keep the same voice.
"""
import argparse
import hashlib
import sys
import wave
from pathlib import Path

import mlx.core as mx
import numpy as np
from mlx_audio.tts.utils import load_model

DESIGN_MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16"
BASE_MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16"
REFERENCE_TEXT = {
    "spanish": "Hola, te doy la bienvenida. En este video te muestro paso a paso cómo completar el proceso, de forma simple y sin apuro.",
    "english": "Hi, and welcome. In this video I will show you, step by step, how to complete the process, simply and at an easy pace.",
}


def synth(model, text, **kwargs):
    chunks = [np.array(r.audio.astype(mx.float32)).reshape(-1) for r in model.generate(text=text, **kwargs)]
    if not chunks:
        sys.exit("Qwen3-TTS returned no audio")
    return np.concatenate(chunks), model.sample_rate


def write_wav(path, audio, rate):
    pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm.tobytes())


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True)
    p.add_argument("--voice", required=True, help="description of the voice")
    p.add_argument("--lang", default="spanish")
    p.add_argument("--refs", required=True, help="folder for the designed reference clips")
    a = p.parse_args()

    text = sys.stdin.buffer.read().decode("utf-8").strip()
    if not text:
        sys.exit("no text on stdin")

    ref_text = REFERENCE_TEXT.get(a.lang, REFERENCE_TEXT["english"])
    ref = Path(a.refs) / (hashlib.sha1(f"{a.voice}|{a.lang}".encode()).hexdigest()[:16] + ".wav")
    if not ref.exists():
        ref.parent.mkdir(parents=True, exist_ok=True)
        audio, rate = synth(load_model(DESIGN_MODEL), ref_text, instruct=a.voice, lang_code=a.lang)
        write_wav(ref, audio, rate)

    audio, rate = synth(load_model(BASE_MODEL), text, ref_audio=str(ref), ref_text=ref_text, lang_code=a.lang)
    write_wav(a.out, audio, rate)


if __name__ == "__main__":
    main()
