"""Generate the synthetic seed photos for the demo.

Every image is a flat illustration, not a photograph, and carries a
"નમૂના ફોટો · DEMO" watermark so nobody mistakes it for real evidence.
Writes apps/api/seed/<name>.webp (960x720), <name>.t.webp (320x240) and
manifest.json with sha256 and the 64-bit dHash the app uses for
near-duplicate checks.

Run: python3 -I tools/gen-samples.py
"""
import hashlib
import io
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "apps" / "api" / "seed"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 960, 720
FONT_GU = "/usr/share/fonts/truetype/noto/NotoSansGujarati-Bold.ttf"
FONT_EN = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# wall colour, sign text, sign colour, ground colour
SCENES = {
    "athwa":    ((214, 196, 160), "અઠવા ગેટ", (30, 90, 160), (120, 118, 112)),
    "ghoddod":  ((188, 200, 206), "ઘોડ દોડ રોડ", (170, 50, 40), (112, 110, 106)),
    "lane":     ((222, 210, 190), "શેરી નં. ૪", (60, 120, 70), (138, 130, 118)),
    "market":   ((205, 180, 150), "શાક માર્કેટ", (140, 80, 30), (118, 112, 104)),
    "canal":    ((180, 196, 170), "નહેર રોડ", (40, 100, 110), (126, 122, 110)),
    "plot":     ((200, 190, 175), "ખાનગી પ્લોટ", (110, 60, 120), (132, 120, 100)),
    "busstop":  ((196, 206, 214), "બસ સ્ટોપ", (200, 120, 20), (110, 112, 114)),
    "far":      ((160, 182, 214), "પીપલોદ", (20, 60, 140), (100, 104, 110)),
}


def noise(img, rnd, amount=10):
    px = img.load()
    for _ in range(W * H // 6):
        x, y = rnd.randrange(W), rnd.randrange(H)
        r, g, b = px[x, y]
        d = rnd.randint(-amount, amount)
        px[x, y] = (max(0, min(255, r + d)), max(0, min(255, g + d)), max(0, min(255, b + d)))


def base(scene, rnd):
    wall, sign, sign_c, ground = SCENES[scene]
    img = Image.new("RGB", (W, H), (150, 190, 225))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 90], fill=(170, 205, 232))
    d.rectangle([0, 90, W, 420], fill=wall)
    for x in range(0, W, 120):  # wall panels
        d.line([x, 90, x, 420], fill=tuple(c - 18 for c in wall), width=3)
    d.rectangle([60, 140, 360, 210], fill=sign_c)
    d.text((80, 150), sign, font=ImageFont.truetype(FONT_GU, 40), fill=(255, 255, 255))
    d.rectangle([0, 420, W, H], fill=ground)
    d.rectangle([0, 420, W, 440], fill=tuple(c + 30 for c in ground))  # kerb
    if scene in ("busstop", "market"):
        d.rectangle([620, 220, 900, 420], fill=(90, 90, 96))
        d.rectangle([640, 240, 880, 400], fill=(60, 64, 70))
    if scene == "plot":
        for x in range(0, W, 40):
            d.line([x, 300, x, 440], fill=(90, 80, 70), width=4)
        d.line([0, 320, W, 320], fill=(90, 80, 70), width=3)
    return img, d


def heap(d, rnd, cx, cy, size):
    colours = [(60, 120, 60), (200, 60, 50), (230, 230, 230), (40, 40, 40), (210, 170, 60), (90, 60, 140), (140, 100, 70)]
    for _ in range(int(140 * size)):
        x = cx + rnd.gauss(0, 120 * size)
        y = cy + abs(rnd.gauss(0, 40 * size)) - 30 * size
        r = rnd.randint(8, int(26 * size) + 8)
        d.ellipse([x - r, y - r * 0.7, x + r, y + r * 0.7], fill=rnd.choice(colours))


def litter(d, rnd, n):
    for _ in range(n):
        x, y = rnd.randrange(W), rnd.randrange(450, H)
        d.rectangle([x, y, x + rnd.randint(6, 18), y + rnd.randint(4, 10)], fill=rnd.choice([(230, 230, 230), (200, 60, 50), (120, 90, 50)]))


def debris(d, rnd, cx, cy):
    for _ in range(90):
        x = cx + rnd.gauss(0, 150)
        y = cy + abs(rnd.gauss(0, 50)) - 20
        s = rnd.randint(14, 40)
        d.rectangle([x, y, x + s, y + s * 0.6], fill=rnd.choice([(170, 80, 60), (150, 150, 150), (190, 170, 140)]))


def bin_(d, overflow, rnd):
    d.rectangle([420, 300, 560, 470], fill=(30, 110, 60))
    d.rectangle([410, 290, 570, 310], fill=(20, 80, 40))
    if overflow:
        heap(d, rnd, 490, 300, 0.6)
        heap(d, rnd, 560, 480, 0.7)


def animal(d):
    d.ellipse([360, 470, 640, 590], fill=(92, 72, 56))
    d.ellipse([600, 480, 700, 540], fill=(92, 72, 56))
    for i, x in enumerate([400, 450, 540, 590]):
        d.line([x, 570, x + (20 if i % 2 else -20), 630], fill=(80, 60, 46), width=12)


def watermark(img):
    d = ImageDraw.Draw(img)
    d.rectangle([W - 330, H - 62, W - 12, H - 12], fill=(0, 0, 0))
    d.text((W - 316, H - 60), "નમૂના ફોટો", font=ImageFont.truetype(FONT_GU, 28), fill=(255, 255, 255))
    d.text((W - 172, H - 52), "· DEMO", font=ImageFont.truetype(FONT_EN, 24), fill=(255, 210, 80))


def make(name, scene, seed, draw=None, blur=0):
    rnd = random.Random(seed)
    img, d = base(scene, rnd)
    if draw:
        draw(d, rnd)
    noise(img, rnd)
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur))
    watermark(img)
    return name, img


def dhash(img):
    g = img.convert("L").resize((9, 8), Image.BILINEAR)
    px = list(g.get_flattened_data()) if hasattr(g, 'get_flattened_data') else list(g.getdata())
    bits = 0
    for y in range(8):
        for x in range(8):
            bits = (bits << 1) | (1 if px[y * 9 + x] > px[y * 9 + x + 1] else 0)
    return f"{bits:016x}"


def webp(img, size=None):
    if size:
        img = img.resize(size, Image.LANCZOS)
    b = io.BytesIO()
    img.save(b, "WEBP", quality=70, method=6)
    return b.getvalue()


IMAGES = [
    make("athwa-heap", "athwa", 1, lambda d, r: heap(d, r, 480, 540, 1.0)),
    make("athwa-heap-2", "athwa", 2, lambda d, r: heap(d, r, 380, 560, 0.9)),  # Swachhata duplicate
    make("athwa-clean", "athwa", 3),
    make("ghoddod-heap", "ghoddod", 4, lambda d, r: heap(d, r, 520, 550, 1.1)),
    make("ghoddod-clean", "ghoddod", 5),
    make("lane-litter", "lane", 6, lambda d, r: litter(d, r, 160)),
    make("lane-clean", "lane", 7),
    make("market-bin", "market", 8, lambda d, r: bin_(d, True, r)),
    make("market-bin-clean", "market", 9, lambda d, r: bin_(d, False, r)),
    make("canal-debris", "canal", 10, lambda d, r: debris(d, r, 480, 540)),
    make("canal-animal", "canal", 11, lambda d, r: animal(d)),
    make("plot-debris", "plot", 12, lambda d, r: debris(d, r, 520, 380)),
    make("busstop-heap", "busstop", 13, lambda d, r: heap(d, r, 300, 560, 0.8)),
    make("busstop-clean", "busstop", 14),
    make("busstop-blurry", "busstop", 15, blur=9),
    make("far-clean", "far", 16),
    make("lane-heap", "lane", 17, lambda d, r: heap(d, r, 600, 560, 0.7)),
    make("market-clean", "market", 18),
    make("market-bin-2", "market", 19, lambda d, r: bin_(d, True, r)),
    make("canal-heap", "canal", 20, lambda d, r: heap(d, r, 440, 550, 0.9)),
    make("canal-clean", "canal", 21),
    make("athwa-heap-3", "athwa", 22, lambda d, r: heap(d, r, 640, 560, 0.6)),
    make("busstop-litter", "busstop", 23, lambda d, r: litter(d, r, 140)),
    make("market-heap", "market", 24, lambda d, r: heap(d, r, 300, 560, 0.8)),
]
# Closed tasks for the dashboard and history: one dirty/clean pair each.
_hist_scenes = ["lane", "ghoddod", "canal", "busstop", "athwa", "market", "lane", "canal"]
for i, sc in enumerate(_hist_scenes, start=1):
    IMAGES.append(make(f"hist-{i}-before", sc, 100 + i, lambda d, r: heap(d, r, 300 + 40 * (i % 5) * 2, 550, 0.7)))
    IMAGES.append(make(f"hist-{i}-after", sc, 200 + i))

manifest = {}
for name, img in IMAGES:
    orig = webp(img)
    thumb = webp(img, (320, 240))
    (OUT / f"{name}.webp").write_bytes(orig)
    (OUT / f"{name}.t.webp").write_bytes(thumb)
    manifest[name] = {
        "sha256": hashlib.sha256(orig).hexdigest(),
        "dhash": dhash(img),
        "bytes": len(orig),
        "width": W,
        "height": H,
    }
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=1))
total = sum(p.stat().st_size for p in OUT.glob("*.webp"))
print(f"{len(manifest)} images, {total // 1024} KB total")
