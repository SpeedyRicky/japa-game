# Joins the rendered animation clips into one phone-friendly demo video, with each character's name and action.
import glob
import os
import shutil
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]
W, H = 540, 676
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
big, small = ImageFont.truetype(F, 34), ImageFont.truetype(F, 20)
CLIPS = [
    ("tolu_walk", "Tolu", "walk"),
    ("adaeze_wave", "Adaeze", "wave"),
    ("morenike_cheer", "Sister Morenike", "cheer"),
    ("officer_wave", "Visa officer", "wave"),
    ("kovacs_idle", "Mr. Kovacs", "idle"),
    ("agent_walk", "The agent", "walk"),
    ("pastor_cheer", "The pastor", "cheer"),
]
SECONDS = 3.0
FPS = 24

tmp = os.path.join(ROOT, "frames_video")
shutil.rmtree(tmp, ignore_errors=True)
os.makedirs(tmp)
n = 0
for folder, name, action in CLIPS:
    files = sorted(glob.glob(os.path.join(ROOT, "anim", folder, "*.png")))
    if not files:
        print("missing", folder)
        continue
    total = int(SECONDS * FPS)
    for i in range(total):
        im = Image.open(files[i % len(files)]).convert("RGB").resize((W, H), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        d.text((24, 22), "JAPA: THE GREAT ESCAPE", font=small, fill=(255, 255, 255))
        d.text((24, H - 92), name, font=big, fill=(250, 204, 21))
        d.text((24, H - 48), f"3D  ·  {action}", font=small, fill=(228, 228, 231))
        im.save(os.path.join(tmp, f"{n:05d}.png"))
        n += 1
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", os.path.join(tmp, "%05d.png"),
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", OUT], check=True)
print("VIDEO", OUT, n, "frames")
