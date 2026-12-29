"""Records the game's lines with Piper's neural voices (https://github.com/rhasspy/piper) into public/voice.

    npx tsx scripts/voices/lines.ts > lines.json
    python render.py lines.json <models dir> <voice id> public/voice

Models: https://huggingface.co/rhasspy/piper-voices (the .onnx and .onnx.json for each model in VOICE_MODEL,
game/voicelines.ts). Needs `pip install piper-tts` and ffmpeg. Existing files are kept, so re-running only adds lines.
"""
import json, os, subprocess, sys, tempfile, wave

try:
    from piper_tts import PiperVoice
except ImportError:
    from piper import PiperVoice

MODELS = {"m1": "en_US-norman-medium", "m2": "en_GB-alan-medium", "f1": "en_US-kristin-medium", "f2": "en_US-hfc_female-medium"}

lines_file, models_dir, vid, out_root = sys.argv[1:5]
jobs = [j for j in json.load(open(lines_file)) if j["voice"] == vid]
voice = PiperVoice.load(os.path.join(models_dir, MODELS[vid] + ".onnx"))
out = os.path.join(out_root, vid)
os.makedirs(out, exist_ok=True)
seen = {}
for n, j in enumerate(jobs):
    if seen.setdefault(j["key"], j["text"]) != j["text"]:
        sys.exit(f"key clash: {j['key']} {seen[j['key']]!r} / {j['text']!r}")
    dest = os.path.join(out, j["key"] + ".mp3")
    if os.path.exists(dest):
        continue
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            voice.synthesize_wav(j["text"], w)
        # Trim the silence at both ends; small mono MP3 that every phone plays.
        trim = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-af", trim, "-ac", "1", "-ar", "22050",
                        "-codec:a", "libmp3lame", "-b:a", "40k", dest], check=True)
    if n % 200 == 0:
        print(vid, n, len(jobs), flush=True)
print(vid, "done", len(jobs))
