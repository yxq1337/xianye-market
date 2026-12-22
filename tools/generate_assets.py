"""Generate original illustrated assets for the XIANYE fresh-market shop.

Run from the project root:
    python tools/generate_assets.py
Requires Pillow. Uses the Windows color emoji font for flat fruit shapes and
draws the rest of the system (stickers, icons, banners) programmatically.
"""

from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PRODUCTS = ASSETS / "products"
ICONS = ASSETS / "icons"
PRODUCTS.mkdir(parents=True, exist_ok=True)
ICONS.mkdir(parents=True, exist_ok=True)

S = 2
EMOJI_FONT = "C:/Windows/Fonts/seguiemj.ttf"
CN_BOLD = "C:/Windows/Fonts/msyhbd.ttc"
LATIN_BOLD = "C:/Windows/Fonts/arialbd.ttf"
LATIN = "C:/Windows/Fonts/bahnschrift.ttf"

PAPER = (255, 253, 246)
CREAM = (251, 244, 225)
LIME = (239, 244, 210)
INK = (38, 37, 31)
ORANGE = (243, 160, 107)
ORANGE_DEEP = (232, 103, 53)
RED = (232, 78, 44)
GREEN = (93, 122, 60)
BLUE = (44, 90, 158)

FONT_CACHE: dict[tuple[str, int], ImageFont.FreeTypeFont] = {}


def px(value: float) -> int:
    return int(round(value * S))


def load_font(kind: str, size: float) -> ImageFont.FreeTypeFont:
    key = (kind, int(round(size * S)))
    if key in FONT_CACHE:
        return FONT_CACHE[key]
    path = {
        "emoji": EMOJI_FONT,
        "cn": CN_BOLD,
        "latin": LATIN_BOLD,
        "bahn": LATIN,
    }[kind]
    index = 0 if path.endswith(".ttc") else 0
    font = ImageFont.truetype(path, int(round(size * S)), index=index)
    FONT_CACHE[key] = font
    return font


def mix(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return (
        round(a[0] + (b[0] - a[0]) * t),
        round(a[1] + (b[1] - a[1]) * t),
        round(a[2] + (b[2] - a[2]) * t),
    )


def rgba(color: tuple[int, int, int], alpha: int = 255) -> tuple[int, int, int, int]:
    return color[0], color[1], color[2], alpha


def gradient(size: tuple[int, int], top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    width, height = size
    image = Image.new("RGB", size, top)
    draw = ImageDraw.Draw(image)
    for y in range(height):
        draw.line([(0, y), (width, y)], fill=mix(top, bottom, y / max(1, height - 1)))
    return image.convert("RGBA")


def emoji(draw: ImageDraw.ImageDraw, x: float, y: float, char: str, size: float) -> None:
    face = load_font("emoji", size)
    draw.text((px(x), px(y)), char, font=face, anchor="mm", embedded_color=True)


def cn_text(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    text: str,
    size: float,
    color: tuple[int, int, int] | tuple[int, int, int, int],
    *,
    anchor: str = "la",
) -> None:
    draw.text((px(x), px(y)), text, font=load_font("cn", size), fill=color, anchor=anchor)


def latin_text(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    text: str,
    size: float,
    color: tuple[int, int, int] | tuple[int, int, int, int],
    *,
    anchor: str = "la",
    bold: bool = True,
) -> None:
    face = load_font("latin" if bold else "bahn", size)
    draw.text((px(x), px(y)), text, font=face, fill=color, anchor=anchor)


def star(draw: ImageDraw.ImageDraw, x: float, y: float, radius: float, color, width: float = 1.5) -> None:
    points = []
    for index in range(8):
        angle = math.pi * index / 4
        r = radius if index % 2 == 0 else radius * 0.28
        points.append((px(x + math.cos(angle) * r), px(y + math.sin(angle) * r)))
    draw.line(points + [points[0]], fill=color, width=max(1, px(width)), joint="curve")


def soft_shadow(image: Image.Image, box: tuple[float, float, float, float], radius: float = 28, alpha: int = 36) -> Image.Image:
    shadow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(shadow)
    draw.ellipse([px(box[0]), px(box[1]), px(box[2]), px(box[3])], fill=rgba(INK, alpha))
    shadow = shadow.filter(ImageFilter.GaussianBlur(px(radius)))
    return Image.alpha_composite(image, shadow)


PRODUCT_ART = [
    # slug, main emoji, extras, background top/bottom, blob, accent
    ("mini-apple", "🍎", [("🍃", 454, 160, 82)], (255, 247, 233), (255, 220, 187), (255, 205, 160), (232, 103, 53)),
    ("strawberry", "🍓", [("🍃", 446, 150, 78)], (255, 241, 239), (255, 216, 214), (255, 198, 195), (232, 78, 44)),
    ("shine-muscat", "🍇", [], (245, 249, 229), (222, 234, 184), (214, 228, 170), (111, 139, 55)),
    ("wogan", "🍊", [("🍃", 448, 154, 80)], (255, 247, 228), (255, 225, 172), (255, 210, 146), (232, 103, 53)),
    ("pineapple", "🍍", [("🍃", 452, 150, 80)], (255, 251, 226), (255, 235, 169), (255, 224, 128), (211, 153, 43)),
    ("blueberry", "🫐", [("🍃", 446, 154, 76)], (243, 245, 252), (222, 227, 246), (209, 217, 241), (89, 105, 168)),
    ("tomato", "🍅", [("🍃", 444, 152, 78)], (255, 243, 238), (255, 218, 207), (255, 204, 188), (232, 78, 44)),
    ("kiwi-red", "🥝", [("🍃", 448, 154, 76)], (243, 249, 230), (226, 236, 190), (214, 227, 172), (111, 139, 55)),
    ("pear", "🍐", [("🍃", 446, 150, 78)], (250, 248, 233), (235, 234, 198), (228, 225, 180), (122, 138, 58)),
    ("ruby-pomelo", "🍊", [], (255, 240, 236), (255, 209, 198), (255, 193, 180), (217, 83, 61)),
    ("kiwi-gold", "🥝", [("🍃", 450, 152, 76)], (244, 249, 229), (226, 236, 190), (214, 227, 172), (111, 139, 55)),
    ("cherries", "🍒", [("🍃", 446, 148, 76)], (255, 240, 244), (255, 207, 218), (255, 188, 205), (194, 45, 69)),
    ("coconut", "🥥", [("🍃", 448, 156, 78)], (242, 248, 239), (218, 235, 214), (204, 226, 198), (122, 106, 78)),
    ("avocado", "🥑", [("🍃", 450, 152, 76)], (245, 249, 232), (222, 235, 190), (211, 228, 172), (95, 125, 58)),
    ("mango", "🥭", [("🍃", 448, 154, 78)], (255, 249, 226), (255, 231, 174), (255, 218, 132), (211, 143, 43)),
    ("eggs", "🥚", [("🐔", 454, 444, 94)], (255, 249, 231), (255, 229, 184), (255, 219, 155), (201, 146, 50)),
    ("pumpkin", "🎃", [], (252, 249, 232), (241, 229, 187), (233, 215, 166), (217, 106, 42)),
    ("corn", "🌽", [("🍃", 446, 154, 80)], (255, 250, 224), (255, 235, 172), (255, 226, 139), (201, 155, 46)),
    ("gift-basket", "🧺", [("🍇", 462, 438, 92), ("🍎", 140, 438, 84)], (255, 246, 233), (255, 222, 196), (255, 207, 174), (232, 103, 53)),
    ("gift-muscat", "🍇", [("🎁", 456, 436, 92)], (246, 249, 226), (228, 235, 190), (216, 228, 172), (232, 103, 53)),
    ("gift-apple", "🍎", [("🎁", 456, 436, 92)], (255, 240, 237), (255, 213, 205), (255, 199, 188), (232, 78, 44)),
    ("gift-daily", "🎁", [("🍊", 456, 438, 92), ("🥝", 146, 438, 82)], (255, 247, 230), (255, 226, 182), (255, 211, 154), (232, 103, 53)),
    ("gift-pear", "🍐", [("🎁", 456, 436, 92)], (250, 248, 232), (235, 233, 198), (226, 225, 180), (232, 103, 53)),
    ("gift-tropical", "🥥", [("🎁", 456, 436, 92), ("🍍", 142, 440, 84)], (252, 248, 231), (239, 229, 191), (230, 217, 169), (232, 103, 53)),
]


def draw_green_grapes(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float) -> None:
    """Sunshine muscat is green; the grape emoji is purple."""
    rng = random.Random(19)
    clusters = [
        (0, -0.22, 0.13), (-0.2, -0.13, 0.12), (0.2, -0.13, 0.12),
        (-0.1, 0.02, 0.135), (0.1, 0.02, 0.135), (0, 0.16, 0.13),
        (-0.22, 0.12, 0.11), (0.22, 0.12, 0.11), (-0.1, 0.3, 0.105),
        (0.1, 0.3, 0.105), (0, 0.43, 0.075),
    ]
    for index, (dx, dy, r) in enumerate(clusters):
        x = cx + dx * size
        y = cy + dy * size
        radius = r * size
        color = (169, 201, 90) if index % 2 == 0 else (190, 216, 120)
        draw.ellipse(
            [px(x - radius), px(y - radius), px(x + radius), px(y + radius)],
            fill=rgba(color),
        )
        draw.ellipse(
            [px(x - radius * 0.4), px(y - radius * 0.5), px(x - radius * 0.05), px(y - radius * 0.18)],
            fill=rgba((226, 238, 174), 165),
        )
    draw.line([(px(cx), px(cy - size * 0.3)), (px(cx + 4), px(cy - size * 0.43))], fill=rgba((96, 105, 47)), width=px(6))
    draw.ellipse(
        [px(cx + 4), px(cy - size * 0.53), px(cx + size * 0.29), px(cy - size * 0.34)],
        fill=rgba((112, 150, 72)),
    )


def draw_red_pomelo(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float) -> None:
    """Coral-red pomelo rather than the orange emoji."""
    radius = size * 0.43
    draw.ellipse(
        [px(cx - radius), px(cy - radius), px(cx + radius), px(cy + radius)],
        fill=rgba((230, 124, 107)),
    )
    draw.ellipse(
        [px(cx - radius * 0.78), px(cy - radius * 0.86), px(cx + radius * 0.1), px(cy - radius * 0.26)],
        fill=rgba((247, 174, 158), 160),
    )
    draw.ellipse(
        [px(cx - radius * 0.62), px(cy - radius * 0.44), px(cx + radius * 0.62), px(cy + radius * 0.63)],
        outline=rgba((196, 90, 78), 120),
        width=px(1.7),
    )
    draw.line([(px(cx), px(cy - radius)), (px(cx + 4), px(cy - radius * 1.26))], fill=rgba((96, 105, 47)), width=px(6))
    draw.ellipse(
        [px(cx + 4), px(cy - radius * 1.42), px(cx + radius * 0.5), px(cy - radius * 1.04)],
        fill=rgba((112, 150, 72)),
    )


def draw_pumpkin(draw: ImageDraw.ImageDraw, cx: float, cy: float, size: float) -> None:
    """A plain ribbed squash, since the pumpkin emoji is a jack-o'-lantern."""
    width = size * 0.94
    height = size * 0.72
    lobes = [(-0.26, 0.72), (0.26, 0.72), (-0.13, 0.9), (0.13, 0.9), (0, 1)]
    for offset, scale in lobes:
        lobe_w = width * scale
        lobe_h = height * (0.9 if scale < 1 else 1)
        x = cx + width * offset
        draw.ellipse(
            [px(x - lobe_w / 2), px(cy - lobe_h / 2), px(x + lobe_w / 2), px(cy + lobe_h / 2)],
            fill=rgba((233, 138, 58) if scale < 0.95 else (241, 153, 72)),
        )
    for offset in (-0.22, 0, 0.22):
        x = cx + width * offset
        draw.arc(
            [px(x - 16), px(cy - height / 2 + 8), px(x + 16), px(cy + height / 2 - 8)],
            100,
            260,
            fill=rgba((196, 100, 44), 120),
            width=px(1.5),
        )
    draw.rounded_rectangle(
        [px(cx - 13), px(cy - height / 2 - 34), px(cx + 13), px(cy - height / 2 + 4)],
        radius=px(6),
        fill=rgba((101, 137, 66)),
    )
    draw.ellipse(
        [px(cx + 6), px(cy - height / 2 - 38), px(cx + 58), px(cy - height / 2 - 8)],
        fill=rgba((112, 150, 72)),
    )


def product_art() -> None:
    for index, (slug, main, extras, top, bottom, blob, accent) in enumerate(PRODUCT_ART):
        width, height = 600, 600
        image = gradient((px(width), px(height)), top, bottom)
        overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        rng = random.Random(index + 7)

        draw.ellipse(
            [px(70), px(96), px(540), px(566)],
            fill=rgba(blob, 150),
        )
        draw.ellipse(
            [px(118), px(92), px(548), px(510)],
            fill=rgba(PAPER, 90),
        )
        draw.ellipse(
            [px(132), px(118), px(476), px(478)],
            fill=rgba(PAPER, 215),
        )
        draw.ellipse(
            [px(144), px(130), px(464), px(466)],
            outline=rgba(accent, 45),
            width=px(1.4),
        )

        # Confetti and small field marks.
        for _ in range(11):
            x = rng.uniform(48, 552)
            y = rng.uniform(42, 450)
            if 140 < x < 460 and 120 < y < 470:
                continue
            draw.ellipse([px(x - 3), px(y - 3), px(x + 3), px(y + 3)], fill=rgba(accent, rng.randint(40, 90)))
        for x, y, r in [(100, 112, 12), (498, 182, 9), (112, 470, 8)]:
            star(draw, x, y, r, rgba(accent, 80), 1.4)

        # Soft fruit shadow.
        shadow = Image.new("RGBA", image.size, (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.ellipse([px(178), px(470), px(432), px(530)], fill=rgba(INK, 34))
        shadow = shadow.filter(ImageFilter.GaussianBlur(px(18)))
        overlay = Image.alpha_composite(overlay, shadow)

        image = Image.alpha_composite(image, overlay)
        draw = ImageDraw.Draw(image)
        if slug == "pumpkin":
            draw_pumpkin(draw, 300, 318, 310)
        elif slug in ("shine-muscat", "gift-muscat"):
            draw_green_grapes(draw, 300, 300, 310)
        elif slug == "ruby-pomelo":
            draw_red_pomelo(draw, 300, 312, 320)
        else:
            emoji(draw, 300, 304, main, 318)
        for extra, x, y, size in extras:
            emoji(draw, x, y, extra, size)

        # Tiny brand tag, kept as texture at card scale.
        tag = (34, 526, 178, 566)
        draw.rounded_rectangle(
            [px(tag[0]), px(tag[1]), px(tag[2]), px(tag[3])],
            radius=px(10),
            fill=rgba(PAPER, 215),
        )
        cn_text(draw, 48, 534, "鲜野", 15, rgba(INK, 220))
        latin_text(draw, 96, 537, "XIANYE", 8, rgba(INK, 130), anchor="la", bold=False)

        final = image.convert("RGB").resize((width, height), Image.LANCZOS)
        final.save(PRODUCTS / f"{slug}.jpg", quality=84, optimize=True, progressive=True)
        print("product", slug)


def hero_art() -> None:
    width, height = 1200, 1150
    image = gradient((px(width), px(height)), (238, 94, 53), (246, 160, 102))
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Soft light behind the copy side.
    glow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([px(40), px(70), px(850), px(880)], fill=rgba((255, 240, 205), 55))
    glow = glow.filter(ImageFilter.GaussianBlur(px(95)))
    overlay = Image.alpha_composite(overlay, glow)
    draw = ImageDraw.Draw(overlay)

    # Sun and clouds.
    draw.ellipse([px(780), px(140), px(1210), px(570)], fill=rgba((255, 242, 200), 235))
    draw.ellipse([px(812), px(172), px(1178), px(538)], outline=rgba(PAPER, 72), width=px(2))
    for cx, cy, scale in [(690, 210, 1.0), (1120, 660, 0.75), (830, 70, 0.6)]:
        draw.ellipse([px(cx - 100 * scale), px(cy - 30 * scale), px(cx + 100 * scale), px(cy + 35 * scale)], fill=rgba(PAPER, 65))
        draw.ellipse([px(cx - 38 * scale), px(cy - 56 * scale), px(cx + 62 * scale), px(cy + 25 * scale)], fill=rgba(PAPER, 65))

    # Confetti.
    rng = random.Random(11)
    for _ in range(28):
        x = rng.uniform(40, 1100)
        y = rng.uniform(40, 1040)
        if x < 800 and y < 830:
            continue
        if rng.random() < 0.5:
            draw.ellipse([px(x - 4), px(y - 4), px(x + 4), px(y + 4)], fill=rgba((255, 246, 220), rng.randint(90, 170)))
        else:
            star(draw, x, y, rng.uniform(5, 10), rgba((255, 246, 220), rng.randint(90, 170)), 1.6)

    # Fruit market cluster (right side and bottom edge).
    emoji(draw, 1020, 200, "🍍", 142)
    emoji(draw, 1130, 370, "🍊", 120)
    emoji(draw, 930, 400, "🍇", 176)
    emoji(draw, 850, 690, "🍓", 145)
    emoji(draw, 1080, 760, "🍒", 112)
    emoji(draw, 1000, 940, "🍑", 130)
    emoji(draw, 800, 1010, "🍎", 112)
    emoji(draw, 620, 1050, "🍉", 112)
    emoji(draw, 500, 890, "🎁", 105)
    emoji(draw, 1110, 1010, "🍈", 95)

    # Cream wave at the bottom to connect to the merchant strip.
    wave = []
    for x in range(0, width + 1, 20):
        wave.append((px(x), px(1090 + math.sin(x / 115) * 16)))
    wave += [(px(width), px(height)), (px(0), px(height))]
    draw.polygon(wave, fill=rgba(PAPER, 235))

    final = Image.alpha_composite(image, overlay).convert("RGB").resize((width, height), Image.LANCZOS)
    final.save(ASSETS / "hero.jpg", quality=86, optimize=True, progressive=True)
    print("hero")


def morning_art() -> None:
    width, height = 1200, 640
    image = gradient((px(width), px(height)), (255, 249, 230), (255, 239, 198))
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    draw.ellipse([px(-180), px(300), px(440), px(820)], fill=rgba((255, 208, 158), 90))
    draw.ellipse([px(780), px(-160), px(1340), px(420)], fill=rgba((235, 240, 190), 120))
    draw.rounded_rectangle([px(30), px(24), px(1170), px(616)], radius=px(28), outline=rgba((236, 145, 92), 58), width=px(1.5))

    # Fruits frame the right and bottom edges.
    emoji(draw, 1000, 190, "🍇", 142)
    emoji(draw, 1120, 370, "🍊", 110)
    emoji(draw, 885, 470, "🍓", 116)
    emoji(draw, 1040, 560, "🍉", 94)
    emoji(draw, 760, 590, "🍋", 84)
    emoji(draw, 480, 590, "🍃", 64)
    emoji(draw, 1130, 100, "⏰", 82)
    emoji(draw, 650, 135, "🚚", 108)

    final = Image.alpha_composite(image, overlay).convert("RGB").resize((width, height), Image.LANCZOS)
    final.save(ASSETS / "morning.jpg", quality=86, optimize=True, progressive=True)
    print("morning")


def crate(draw: ImageDraw.ImageDraw, box: tuple[float, float, float, float], fruits: list[str], tone=(177, 126, 75)) -> None:
    x1, y1, x2, y2 = box
    draw.rounded_rectangle([px(x1), px(y1), px(x2), px(y2)], radius=px(10), fill=rgba(tone))
    draw.rectangle([px(x1 + 8), px(y1 + 10), px(x2 - 8), px(y1 + 24)], fill=rgba(mix(tone, PAPER, 0.18)))
    for line_y in (y1 + 38, y1 + 62):
        draw.line([(px(x1 + 8), px(line_y)), (px(x2 - 8), px(line_y))], fill=rgba(mix(tone, INK, 0.2)), width=px(1.2))
    count = len(fruits)
    for index, fruit in enumerate(fruits):
        columns = 3 if count > 2 else count
        row = index // columns
        col = index % columns
        cx = x1 + (x2 - x1) * (col + 1) / (columns + 1)
        cy = y1 + 24 + row * 40
        emoji(draw, cx, cy, fruit, 54)


def store_art() -> None:
    width, height = 1200, 640
    image = gradient((px(width), px(height)), (246, 237, 217), (232, 215, 188))
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Back wall and floor.
    draw.rectangle([px(0), px(0), px(width), px(455)], fill=rgba((248, 238, 216)))
    draw.polygon(
        [(px(0), px(455)), (px(width), px(455)), (px(width), px(height)), (px(0), px(height))],
        fill=rgba((224, 204, 172)),
    )
    for line in range(0, width + 1, 120):
        draw.line([(px(line), px(455)), (px(width / 2 + (line - width / 2) * 1.8), px(height))], fill=rgba((202, 180, 148), 90), width=px(1))
    for line in range(500, height, 42):
        draw.line([(px(0), px(line)), (px(width), px(line))], fill=rgba((202, 180, 148), 60), width=px(1))

    # Awning.
    draw.polygon(
        [(px(40), px(48)), (px(1160), px(48)), (px(1120), px(144)), (px(80), px(144))],
        fill=rgba((238, 244, 207)),
    )
    stripe_width = (1120 - 80) / 10
    for index in range(10):
        if index % 2 == 0:
            x1 = 80 + index * stripe_width
            draw.polygon(
                [(px(x1), px(52)), (px(x1 + stripe_width), px(52)), (px(x1 + stripe_width - 4), px(140)), (px(x1 - 4), px(140))],
                fill=rgba((124, 148, 83)),
            )
    draw.line([(px(80), px(144)), (px(1120), px(144))], fill=rgba(INK, 80), width=px(2))

    # Warm shop sign.
    draw.rounded_rectangle([px(420), px(70), px(780), px(142)], radius=px(12), fill=rgba(PAPER, 240), outline=rgba(INK, 90), width=px(2))
    cn_text(draw, 600, 106, "鲜野市集", 32, rgba(INK, 235), anchor="mm")

    # Back shelves.
    for side, start in (("left", 70), ("right", 830)):
        draw.rounded_rectangle([px(start), px(180), px(start + 300), px(470)], radius=px(8), fill=rgba((186, 139, 88)))
        draw.rectangle([px(start + 12), px(194), px(start + 288), px(210)], fill=rgba((210, 170, 118)))
        draw.rectangle([px(start + 12), px(300), px(start + 288), px(316)], fill=rgba((210, 170, 118)))
        draw.rectangle([px(start + 12), px(406), px(start + 288), px(422)], fill=rgba((210, 170, 118)))
        fruit_sets = [
            ["🍎", "🍊", "🍐"],
            ["🍇", "🍋", "🥝"],
            ["🍑", "🍅", "🫐"],
        ]
        for row_index, fruits in enumerate(fruit_sets):
            base_y = 240 + row_index * 106
            for col_index, fruit in enumerate(fruits):
                emoji(draw, start + 60 + col_index * 88, base_y, fruit, 62)

    # Center aisle table and front crates.
    draw.rounded_rectangle([px(420), px(420), px(780), px(476)], radius=px(12), fill=rgba((205, 155, 99)))
    draw.rectangle([px(440), px(476), px(460), px(560)], fill=rgba((167, 118, 72)))
    draw.rectangle([px(740), px(476), px(760), px(560)], fill=rgba((167, 118, 72)))
    crate(draw, (130, 430, 390, 570), ["🍊", "🍎", "🍐", "🍋", "🥝", "🍑"])
    crate(draw, (800, 430, 1070, 570), ["🍇", "🍓", "🫐", "🍒", "🍅", "🍈"])
    crate(draw, (350, 520, 830, 632), ["🍉", "🥭", "🍍", "🧺", "🍊", "🍎"])

    # Lights and plants.
    for x in (240, 600, 960):
        draw.line([(px(x), px(0)), (px(x), px(44))], fill=rgba(INK, 60), width=px(2))
        draw.ellipse([px(x - 20), px(28), px(x + 20), px(68)], fill=rgba((255, 230, 168), 235), outline=rgba(INK, 60), width=px(1.4))
    emoji(draw, 1080, 350, "🪴", 72)

    final = Image.alpha_composite(image, overlay).convert("RGB").resize((width, height), Image.LANCZOS)
    final.save(ASSETS / "store-scene.jpg", quality=86, optimize=True, progressive=True)
    print("store-scene")


def logo_art() -> None:
    size = 240
    image = Image.new("RGBA", (px(size), px(size)), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.ellipse([px(8), px(8), px(232), px(232)], fill=rgba(ORANGE))
    draw.ellipse([px(16), px(16), px(224), px(224)], fill=rgba(PAPER))
    draw.ellipse([px(58), px(82), px(182), px(206)], fill=rgba((240, 138, 75)))
    draw.ellipse([px(76), px(96), px(116), px(134)], fill=rgba((250, 179, 122), 150))
    # Leaf.
    draw.ellipse([px(126), px(44), px(196), px(96)], fill=rgba((112, 150, 72)))
    draw.line([(px(146), px(88)), (px(138), px(122))], fill=rgba((70, 105, 45)), width=px(4))
    # Face.
    draw.ellipse([px(98), px(146), px(112), px(160)], fill=rgba(INK))
    draw.ellipse([px(148), px(146), px(162), px(160)], fill=rgba(INK))
    draw.arc([px(108), px(150), px(154), px(184)], 20, 160, fill=rgba(INK), width=px(4))
    draw.ellipse([px(86), px(164), px(106), px(176)], fill=rgba((248, 174, 153), 190))
    draw.ellipse([px(156), px(164), px(176), px(176)], fill=rgba((248, 174, 153), 190))
    draw.ellipse([px(98), px(156), px(106), px(164)], fill=rgba(PAPER, 120))
    image = image.resize((size, size), Image.LANCZOS)
    image.save(ASSETS / "logo.png", optimize=True)
    print("logo")


ICON_NAMES = ["home", "grid", "cart", "pin", "user", "chat", "phone", "search", "basket", "scooter"]


def icon_base() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    image = Image.new("RGBA", (px(96), px(96)), (0, 0, 0, 0))
    return image, ImageDraw.Draw(image)


def stroke(draw: ImageDraw.ImageDraw, points: list[tuple[float, float]], color, width: float = 5.5) -> None:
    scaled = [(px(x), px(y)) for x, y in points]
    draw.line(scaled, fill=color, width=px(width), joint="curve")
    for x, y in points:
        r = width / 2
        draw.ellipse([px(x - r), px(y - r), px(x + r), px(y + r)], fill=color)


def circle(draw: ImageDraw.ImageDraw, x: float, y: float, r: float, color, widths: float = 5.5, fill=None) -> None:
    draw.ellipse([px(x - r), px(y - r), px(x + r), px(y + r)], outline=color, width=px(widths), fill=fill)


def draw_icon(name: str, color: tuple[int, int, int]) -> Image.Image:
    image, draw = icon_base()
    c = rgba(color)

    if name == "home":
        stroke(draw, [(15, 47), (48, 17), (81, 47)], c)
        stroke(draw, [(23, 41), (23, 80), (73, 80), (73, 41)], c)
        stroke(draw, [(40, 80), (40, 59), (56, 59), (56, 80)], c)
    elif name == "grid":
        for x, y in [(17, 17), (54, 17), (17, 54), (54, 54)]:
            draw.rounded_rectangle([px(x), px(y), px(x + 25), px(y + 25)], radius=px(5), outline=c, width=px(5))
    elif name == "cart":
        stroke(draw, [(12, 19), (20, 19), (29, 62), (73, 62), (82, 31), (24, 31)], c)
        for x in (36, 68):
            draw.ellipse([px(x - 6), px(78 - 6), px(x + 6), px(78 + 6)], fill=c)
    elif name == "pin":
        draw.arc([px(27), px(14), px(69), px(56)], 150, 390, fill=c, width=px(5.5))
        stroke(draw, [(31, 45), (48, 82), (65, 45)], c)
        draw.ellipse([px(42), px(29), px(54), px(41)], fill=c)
    elif name == "user":
        circle(draw, 48, 31, 15, c)
        draw.arc([px(21), px(48), px(75), px(102)], 200, 340, fill=c, width=px(5.5))
    elif name == "chat":
        draw.rounded_rectangle([px(14), px(20), px(82), px(67)], radius=px(15), outline=c, width=px(5))
        stroke(draw, [(32, 67), (29, 82), (47, 67)], c)
        for x in (32, 48, 64):
            draw.ellipse([px(x - 3), px(40 - 3), px(x + 3), px(40 + 3)], fill=c)
    elif name == "phone":
        draw.rounded_rectangle([px(27), px(12), px(69), px(84)], radius=px(8), outline=c, width=px(5))
        stroke(draw, [(40, 22), (56, 22)], c, 3.5)
        draw.ellipse([px(44), px(72), px(52), px(80)], fill=c)
    elif name == "search":
        circle(draw, 41, 41, 23, c, 5.5)
        stroke(draw, [(59, 59), (81, 81)], c, 5.5)
    elif name == "basket":
        stroke(draw, [(14, 33), (82, 33), (73, 82), (23, 82), (14, 33)], c)
        draw.arc([px(29), px(9), px(67), px(45)], 180, 360, fill=c, width=px(5))
        for x in (36, 48, 60):
            stroke(draw, [(x, 35), (x, 79)], c, 3.5)
    elif name == "scooter":
        for x in (27, 71):
            circle(draw, x, 76, 10, c, 5)
        stroke(draw, [(26, 66), (54, 66), (65, 47), (84, 47)], c)
        stroke(draw, [(64, 47), (60, 29)], c)
        stroke(draw, [(56, 29), (70, 29)], c)
        stroke(draw, [(39, 58), (58, 58)], c, 4)
        draw.rounded_rectangle([px(70), px(54), px(86), px(68)], radius=px(3), outline=c, width=px(3.5))
    else:
        raise ValueError(name)

    return image.resize((96, 96), Image.LANCZOS)


def icons() -> None:
    variants = {
        "home": ["home", "home-active"],
        "grid": ["grid", "grid-active"],
        "pin": ["pin", "pin-active"],
        "user": ["user", "user-active"],
    }
    for name, files in variants.items():
        draw_icon(name, INK).save(ICONS / f"{files[0]}.png", optimize=True)
        draw_icon(name, ORANGE_DEEP).save(ICONS / f"{files[1]}.png", optimize=True)
    draw_icon("cart", INK).save(ICONS / "cart.png", optimize=True)
    draw_icon("cart", PAPER).save(ICONS / "cart-white.png", optimize=True)
    for name in ["chat", "phone", "search", "basket", "scooter"]:
        draw_icon(name, INK).save(ICONS / f"{name}.png", optimize=True)
    print("icons")


def contact_sheets() -> None:
    from PIL import Image as PILImage

    tiles = []
    for slug, *_ in PRODUCT_ART:
        tile = PILImage.open(PRODUCTS / f"{slug}.jpg").convert("RGB")
        tile.thumbnail((180, 180), Image.LANCZOS)
        tiles.append(tile)
    cols = 6
    rows = (len(tiles) + cols - 1) // cols
    sheet = PILImage.new("RGB", (cols * 180, rows * 180), CREAM)
    for index, tile in enumerate(tiles):
        sheet.paste(tile, ((index % cols) * 180, (index // cols) * 180))
    sheet.save(ROOT / "tools" / "product-sheet.jpg", quality=86)

    icon_sheet = PILImage.new("RGB", (96 * 6, 96 * 2), PAPER)
    names = ["home", "grid", "cart-white", "pin", "user", "chat", "phone", "search", "basket", "scooter"]
    for index, name in enumerate(names):
        icon = PILImage.open(ICONS / f"{name}.png").convert("RGBA")
        banner = PILImage.new("RGBA", (96, 96), (239, 244, 210, 255) if name != "cart-white" else (243, 160, 107, 255))
        banner.alpha_composite(icon)
        icon_sheet.paste(banner.convert("RGB"), ((index % 6) * 96, (index // 6) * 96))
    icon_sheet.save(ROOT / "tools" / "icon-sheet.jpg", quality=88)
    print("sheets")


def main() -> None:
    product_art()
    hero_art()
    morning_art()
    store_art()
    logo_art()
    icons()
    contact_sheets()
    print("done")


if __name__ == "__main__":
    main()
