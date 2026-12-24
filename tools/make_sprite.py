"""Build a 24x24 pixel sprite sheet: rows = side walk, front idle, front wave, hero wave
(4 frames each)."""
from PIL import Image
import sys

PAL = {
    '.': None,
    'K': (18, 14, 36),     # outline (site --ink)
    'H': (43, 33, 64),     # hair
    'h': (74, 63, 122),    # hair shine
    'S': (154, 100, 64),   # skin
    's': (116, 72, 44),    # skin shade
    'G': (251, 231, 181),  # glasses frame (cream)
    'L': (76, 194, 242),   # lens (blue)
    'T': (126, 224, 107),  # hoodie (green)
    't': (79, 174, 69),    # hoodie shade
    'C': (251, 231, 181),  # hoodie strings
    'P': (74, 63, 122),    # trousers
    'p': (52, 43, 92),     # far leg, in shade
    'B': (12, 9, 26),      # shoes, portrait and icons
    'W': (251, 231, 181),  # shoes, hero scene: pale so the steps show on the dark scene
    'w': (170, 152, 128),  # far shoe, in shade
}

BODY = [
 "........................",
 "........KKKKKKKK........",
 "......KKHHHHHHHHKK......",
 ".....KHHHhhHHHHHHHK.....",
 "....KHHHhHHHHHHHHHHK....",
 "....KHHHHHHHHHHHHHHK....",
 "....KHHSSSSSSSSSSHHK....",
 "....KHSSSSSSSSSSSSHK....",
 "....KGGGGGGSSGGGGGGK....",
 "....KGLKLLGSSGLLKLGK....",
 "....KGGGGGGSSGGGGGGK....",
 "....KSSSSSSssSSSSSSK....",
 "....KSSSSSsKKsSSSSSK....",
 ".....KSSSSSSSSSSSSK.....",
 "......KKSSSSSSSSKK......",
 ".....KTTTTKssKTTTTK.....",
 "....KTTTTTTCCTTTTTTK....",
 "...KTTKTTTTCCTTTTKTTK...",
 "...KTtKTTTTTTTTTTKtTK...",
 "...KSSKttttttttttKSSK...",
 "....KKKPPPPPPPPPPKKK....",
]
LEGS = {
 'stand': [".......KPPPKKPPPK.......",
           ".......KPPPKKPPPK.......",
           "......KBBBBKKBBBBK......"],
}
for v in LEGS.values():
    assert all(len(r) == 24 for r in v)
assert len(BODY) == 21 and all(len(r) == 24 for r in BODY), [len(r) for r in BODY]

def grid(body_down=0, legs='stand', blink=False, wave=None):
    g = [list("." * 24) for _ in range(24)]
    for i, row in enumerate(LEGS[legs]):
        g[21 + i] = list(row)
    for y, row in enumerate(BODY):
        yy = y + body_down
        if yy > 23:
            continue
        for x, c in enumerate(row):
            if c != '.':
                g[yy][x] = c
    d = body_down
    if blink:  # pupils vanish, lens shows a lid line
        for x in (7, 16):
            g[9 + d][x] = 'L'
        for x in range(6, 10):
            g[9 + d][x] = 'K' if x in (7, 8) else g[9 + d][x]
        for x in range(14, 18):
            g[9 + d][x] = 'K' if x in (15, 16) else g[9 + d][x]
    if wave:
        # clear right arm, close the torso edge
        for y in (17, 18, 19):
            for x in (18, 19, 20):
                g[y + d][x] = '.'
            g[y + d][17] = 'K'
        g[16 + d][19] = 'K'
        # raised arm, drawn as rows of (y, x0, pixels) overlays
        A = [(8, 20, "KKK"), (9, 20, "SSSK"), (10, 20, "SSSK"), (11, 20, "KSSK"),
             (12, 20, "KTTK"), (13, 20, "KTTK"), (14, 19, "KTtK"), (15, 19, "TTK"), (16, 18, "TTK")]
        B = [(9, 21, "KKK"), (10, 20, "KSSSK"[:4]), (11, 20, "KSSS"), (12, 20, "KSSK"),
             (13, 20, "KTTK"), (14, 19, "KTtK"), (15, 19, "TTK"), (16, 18, "TTK")]
        rows = A if wave == 1 else B
        arm = {}
        for y, x0, px in rows:
            for i, c in enumerate(px):
                if x0 + i < 24:
                    arm[(y, x0 + i)] = c
        if wave == 2:
            arm[(10, 23)] = 'K'; arm[(11, 23)] = 'K'; arm[(12, 23)] = 'K'
        for (y, x), c in arm.items():
            g[y + d][x] = c
    return g

# Side view, facing right. The body is 20 rows; the legs fill the rows below it.
SIDE_BODY = [
 "........................",
 "......KKKKKKKK..........",
 "....KKHHHHHHHHKK........",
 "...KHHHhhHHHHHHHK.......",
 "..KHHHhHHHHHHHHHHK......",
 "..KHHHHHHHHHHHHHHK......",
 "..KHHHHHHHHHSSSSSK......",
 "..KHHHHHHHHSSSSSSK......",
 "..KHHHHHHHSSGGGGGGK.....",
 "..KHHHSSGGGGGLLKLGK.....",
 "..KHHHSsSSSSGGGGGGSK....",
 "...KHHSSSSSSSSSSSSK.....",
 "...KHSSSSSSSSSSKKK......",
 "....KSSSSSSSSSSSSK......",
 ".....KKssSSSSSKKK.......",
 "....KttTTTTTTTK.........",
 "....KtTTTTTTTTCK........",
 ".....KTTTTTTTTCK........",
 ".....KTTTTTTTTTK........",
 ".....KtttttttttK........",
]
# Contact poses sit one pixel lower than passing poses, which gives the walk its bob.
SIDE_LEGS = {
 'near_forward': ["....KpppPPPPPPK.........",
                  "...KpppK..KPPPPK........",
                  "..KwwwK....KWWWWK......."],
 'near_back':    ["....KPPPPPppppK.........",
                  "...KPPPK..KppppK........",
                  "..KWWWK....KwwwwK......."],
 'near_support': [".....KPPPPPPPPK.........",
                  "......KPPPPpppK.........",
                  "....KwKPPPKKKK..........",
                  "....KKKWWWWK............"],
 'far_support':  [".....KPPPPPPPPK.........",
                  "......KppPPPPPK.........",
                  "....KWKpppKKKK..........",
                  "....KKKwwwwK............"],
}
# Near arm, as (y, x0, pixels) overlays on the undropped body.
SIDE_ARMS = {
 'down':    [(15, 8, "ttt"), (16, 8, "ttt"), (17, 8, "ttt"), (18, 8, "SSS"), (19, 8, "SSS")],
 'forward': [(15, 8, "ttt"), (16, 9, "ttt"), (17, 10, "ttttK"), (18, 12, "ttSSK"), (19, 13, "KSSK"), (20, 14, "KK")],
 'back':    [(15, 8, "ttt"), (16, 6, "tttt"), (17, 3, "Ktttt"), (18, 2, "KSStt"), (19, 2, "KSSK"), (20, 3, "KK")],
}
assert all(len(r) == 24 for r in SIDE_BODY + sum(SIDE_LEGS.values(), []))

def side_grid(legs, arm):
    leg_rows = SIDE_LEGS[legs]
    drop = 24 - len(leg_rows) - len(SIDE_BODY)
    blank = ["." * 24] * drop
    g = [list(row) for row in blank + SIDE_BODY + leg_rows]
    for y, x0, px in SIDE_ARMS[arm]:
        g[y + drop][x0:x0 + len(px)] = px
    assert all(len(row) == 24 for row in g)
    return g

def pale_shoes(g):
    return [['W' if c == 'B' else c for c in row] for row in g]

FRAMES = [
    # side walk: each arm swings against the leg on its own side
    [side_grid('near_forward', 'back'), side_grid('near_support', 'down'),
     side_grid('near_back', 'forward'), side_grid('far_support', 'down')],
    # idle: stand, breathe, stand, blink
    [grid(0), grid(1), grid(0), grid(0, blink=True)],
    # wave
    [grid(0, wave=1), grid(0, wave=2), grid(0, wave=1), grid(0, wave=2)],
    # hero wave: turns to face the visitor, keeping the side view's pale shoes
    [pale_shoes(grid(0, wave=1)), pale_shoes(grid(0, wave=2))] * 2,
]

sheet = Image.new("RGBA", (24 * 4, 24 * len(FRAMES)), (0, 0, 0, 0))
for r, row in enumerate(FRAMES):
    for f, g in enumerate(row):
        for y in range(24):
            for x in range(24):
                c = PAL[g[y][x]]
                if c:
                    sheet.putpixel((f * 24 + x, r * 24 + y), c + (255,))
sheet.save(sys.argv[1] if len(sys.argv) > 1 else "sprite.png")

# preview: sheet x10 on site purple
pv = Image.new("RGBA", sheet.size, (42, 31, 84, 255)); pv.alpha_composite(sheet)
pv.resize((sheet.width * 8, sheet.height * 8), Image.Resampling.NEAREST).save("preview.png")

# icon: idle frame on purple, 64px; share image 480px
icon = Image.new("RGBA", (24, 24), (42, 31, 84, 255)); icon.alpha_composite(sheet.crop((0, 24, 24, 48)))
icon.resize((64, 64), Image.Resampling.NEAREST).save("icon.png")
share = Image.new("RGBA", (30, 30), (42, 31, 84, 255)); share.alpha_composite(sheet.crop((0, 24, 24, 48)), (3, 4))
share.resize((480, 480), Image.Resampling.NEAREST).save("share.png")
