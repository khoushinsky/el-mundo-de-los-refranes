# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["kokoro==0.9.4", "piper-tts==1.9.1", "soundfile==0.14.0"]
# ///
"""Render the project's static dialogue to MP3. Requires Node 24+, uv and ffmpeg."""
import argparse
from functools import cache
import io
import json
from pathlib import Path
import subprocess
import wave

MODEL_ROOT = "https://huggingface.co/hexgrad/Kokoro-82M/resolve/f3ff3571791e39611d31c381e3a41a3af07b4987"
PIPER_ROOT = "https://huggingface.co/rhasspy/piper-voices/resolve/58a8b9408e89ae616f72cdef2df05ebce43aa58d"
PIPER_MODELS = {
    "ald": "es/es_MX/ald/medium/es_MX-ald-medium.onnx",
    "sharvard": "es/es_ES/sharvard/medium/es_ES-sharvard-medium.onnx",
}
# Rates are tuned by delivery. Piper speaker 0 and 1 are separately trained speakers.
KOKORO_CAST = {
    "ines": ("ef_dora", 0.89),
    "nico": ("em_alex", 1.04),
    "don-acacio": ("em_santa", 0.90),
    "tomas": ("em_alex", 0.97),
    "elias": ("em_santa", 0.88),
    "marisol": ("ef_dora", 1.04),
    "bruno": ("em_alex", 0.88),
    "nerea": ("ef_dora", 0.97),
    "violeta": ("ef_dora", 1.05),
    "martin": ("em_santa", 0.94),
    "ada": ("ef_dora", 0.90),
    "narrador": ("em_santa", 0.94),
    "elvira": ("ef_dora", 0.91),
    "gabriela": ("ef_dora", 1.07),
    "pilar": ("ef_dora", 0.90),
    "alba": ("ef_dora", 1.11),
    "vera": ("ef_dora", 0.95),
    "pascual": ("em_santa", 1.04),
    "oscar": ("em_alex", 1.07),
    "ismael": ("em_alex", 0.94),
}
PIPER_CAST = {
    "luz": ("sharvard", 1, 0.91),
    "candelaria": ("sharvard", 1, 1.19),
    "amalia": ("sharvard", 1, 1.10),
    "jacinta": ("sharvard", 1, 1.02),
    "celia": ("sharvard", 1, 1.04),
    "rocio": ("sharvard", 1, 1.15),
    "salvador": ("sharvard", 0, 1.04),
    "omar": ("ald", 0, 1.04),
    "yago": ("sharvard", 0, 0.96),
    "teresa": ("sharvard", 1, 1.11),
    "aitana": ("sharvard", 1, 0.94),
    "rosa": ("sharvard", 1, 1.12),
    "clara": ("sharvard", 1, 1.01),
    "irene": ("sharvard", 1, 1.04),
    "lina": ("sharvard", 1, 0.96),
    "aurora": ("sharvard", 1, 1.23),
    "petra": ("sharvard", 1, 1.15),
    "berta": ("sharvard", 1, 0.95),
    "abel": ("sharvard", 0, 0.95),
    "nicolas": ("sharvard", 0, 1.10),
    "damian": ("sharvard", 0, 1.18),
    "felix": ("ald", 0, 0.92),
    "aprendiz": ("ald", 0, 0.96),
    "lectura": ("ald", 0, 1.03),
}


def model_file(directory, name, url):
    target = directory / name
    if not target.exists():
        partial = target.with_suffix(target.suffix + ".part")
        subprocess.run(["curl", "--retry", "2", "-fsSL", url, "-o", partial], check=True)
        partial.replace(target)
    return target


def infer_engine(track):
    return "kokoro" if track["language"] == "en" or track["character"] in KOKORO_CAST else "piper"


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--cache", type=Path, default=Path.home() / ".cache" / "refranero-voices")
    cli.add_argument("--engine", choices=["kokoro", "piper"])
    cli.add_argument("--refresh-character", action="append", default=[], help="Re-render existing clips for this voice key")
    cli.add_argument("--skip-collection", action="store_true", help="Build common options while editing the script")
    args = cli.parse_args()
    checkout = Path(__file__).resolve().parent.parent
    args.cache.mkdir(parents=True, exist_ok=True)
    tracks = json.loads(subprocess.check_output(
        ["node", "scripts/collect-voice-lines.mjs", *(["--skip-collection"] if args.skip_collection else [])],
        cwd=checkout, text=True,
    ))
    output = checkout / "public" / "voices"
    output.mkdir(exist_ok=True)

    @cache
    def piper_voice(name):
        from piper_tts import PiperVoice
        resource = PIPER_ROOT + "/" + PIPER_MODELS[name]
        model = model_file(args.cache, name + ".onnx", resource)
        config = model_file(args.cache, name + ".onnx.json", resource + ".json")
        return PiperVoice.load(model, config_path=config)

    @cache
    def kokoro_voice(language, pack):
        import torch
        from kokoro import KModel, KPipeline
        from misaki.espeak import EspeakG2P
        torch.set_num_threads(4)
        model = kokoro_model(KModel)
        pipeline = KPipeline(lang_code="e", repo_id="hexgrad/Kokoro-82M", model=model)
        g2p = None if language == "es" else EspeakG2P(language="en-us")
        key = model_file(args.cache, pack + ".pt", MODEL_ROOT + "/voices/" + pack + ".pt")
        tensor = torch.load(key, weights_only=True, map_location="cpu")
        return pipeline, tensor, g2p

    @cache
    def kokoro_model(cls):
        weights = model_file(args.cache, "kokoro-v1_0.pth", MODEL_ROOT + "/kokoro-v1_0.pth")
        config = model_file(args.cache, "config.json", MODEL_ROOT + "/config.json")
        return cls(repo_id="hexgrad/Kokoro-82M", model=str(weights), config=str(config)).eval()

    def synthesize(track):
        text = track["text"].replace("_____", " … ")
        if infer_engine(track) == "piper":
            from piper_tts import SynthesisConfig
            name, reader, length = PIPER_CAST.get(track["character"], PIPER_CAST["lectura"])
            voice = piper_voice(name)
            raw = io.BytesIO()
            with wave.open(raw, "wb") as wav:
                voice.synthesize_wav(text, wav, SynthesisConfig(speaker_id=reader, length_scale=length, sentence_silence=0.22))
            return raw.getvalue()

        import numpy as np
        import soundfile
        language = track["language"]
        pack, speed = ("af_heart", 0.93) if language == "en" else KOKORO_CAST[track["character"]]
        pipeline, tensor, g2p = kokoro_voice(language, pack)
        if g2p:
            phonemes, _ = g2p(text)
            segments = pipeline.generate_from_tokens(phonemes, tensor, speed=speed)
        else:
            segments = pipeline(text, voice=tensor, speed=speed)
        audio = [part.audio.detach().numpy() for part in segments if part.audio is not None]
        if not audio:
            raise RuntimeError("No audio for " + track["id"] + ": " + text)
        pause = np.zeros(3600)
        pcm = np.concatenate([part for chunk in audio for part in (chunk, pause)])
        peak = np.max(np.abs(pcm))
        raw = io.BytesIO()
        soundfile.write(raw, pcm * min(1.5, 0.84 / max(0.01, peak)), 24000, format="WAV")
        return raw.getvalue()

    subset = [track for track in tracks if not args.engine or infer_engine(track) == args.engine]
    missing = [track for track in subset if track["character"] in args.refresh_character
               or not (output / (track["id"] + ".mp3")).exists()]
    for index, track in enumerate(missing, 1):
        destination = output / (track["id"] + ".mp3")
        partial = destination.with_suffix(".part")
        audio = synthesize(track)
        subprocess.run([
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", "pipe:0",
            "-af", "highpass=f=65,alimiter=limit=0.85", "-ac", "1", "-ar", "24000",
            "-codec:a", "libmp3lame", "-q:a", "5", "-f", "mp3", partial,
        ], input=audio, check=True)
        partial.replace(destination)
        if index == 1 or index % 25 == 0 or index == len(missing):
            print(f"Rendered {index}/{len(missing)} {args.engine or ''} clips", flush=True)

    manifest = checkout / "src" / "systems" / "recorded-voices.json"
    ready = sorted(file.stem for file in output.glob("*.mp3"))
    manifest.write_text(json.dumps(ready, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Manifest contains {len(ready)} offline recordings.")


if __name__ == "__main__":
    main()
