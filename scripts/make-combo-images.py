"""Branded square images for the two combo products (cart line + sharing).

    python3 -I scripts/make-combo-images.py <femzou-store folder>
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = sys.argv[1]
OUT = os.path.join(ROOT, "catalog/images/_combos"); os.makedirs(OUT, exist_ok=True)
AV = "/System/Library/Fonts/Avenir Next.ttc"
RUPEE_FONT = "/System/Library/Fonts/Kohinoor.ttc"
def font(size, idx): return ImageFont.truetype(AV, size, index=idx)
INK, GOLD, CREAM = (27, 24, 21), (233, 207, 149), (244, 239, 230)
PICKS = ["glutathione-foaming-facewash/01.jpg", "aloe-vera-gel/01.jpg", "onion-hair-oil/01.jpg", "hydrarevive-moisture-restore-lotion/01.jpg", "peach-body-lotion/01.jpg"]
def centered(d, y, text, f, fill):
    w = d.textlength(text, font=f); d.text(((1200 - w) / 2, y), text, font=f, fill=fill)
for n, price in [(3, "799"), (5, "999")]:
    im = Image.new("RGB", (1200, 1200), INK)
    glow = Image.new("RGB", (1200, 1200), INK); gd = ImageDraw.Draw(glow)
    gd.ellipse((150, -350, 1050, 550), fill=(70, 58, 38)); glow = glow.filter(ImageFilter.GaussianBlur(160))
    im = Image.blend(im, glow, 0.9); d = ImageDraw.Draw(im)
    centered(d, 120, "F E M Z O U   C O M B O", font(34, 5), GOLD)
    centered(d, 190, "Pick any", font(64, 0), CREAM)
    centered(d, 250, str(n), font(330, 5), (255, 255, 255))
    # Avenir has no rupee sign: draw it in Kohinoor Devanagari, the rest in Avenir, centred together
    f1, f2 = font(92, 5), ImageFont.truetype(RUPEE_FONT, 92, index=2)
    a, r, b = "for ", "₹", price
    wa, wr, wb = d.textlength(a, font=f1), d.textlength(r, font=f2), d.textlength(b, font=f1)
    x = (1200 - (wa + wr + wb)) / 2
    d.text((x, 600), a, font=f1, fill=GOLD)
    d.text((x + wa, 600), r, font=f2, fill=GOLD)
    d.text((x + wa + wr, 600), b, font=f1, fill=GOLD)
    tile, gap = (190 if n == 3 else 150), 22
    total = n * tile + (n - 1) * gap; x0 = (1200 - total) // 2; y0 = 790
    for i in range(n):
        p = Image.open(os.path.join(ROOT, "catalog/images", PICKS[i])).convert("RGB")
        s = min(p.size); p = p.crop(((p.width - s) // 2, (p.height - s) // 2, (p.width + s) // 2, (p.height + s) // 2)).resize((tile, tile), Image.LANCZOS)
        mask = Image.new("L", (tile, tile), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, tile - 1, tile - 1), 26, fill=255)
        im.paste(p, (x0 + i * (tile + gap), y0), mask)
    centered(d, 1065, "Mix and match across face, hair and body care", font(34, 0), (200, 192, 180))
    im.save(os.path.join(OUT, f"combo-any-{n}.jpg"), quality=88)
    print("wrote", f"combo-any-{n}.jpg")
