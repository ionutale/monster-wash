#!/usr/bin/env python3
"""Build the action cutout, socket and icon from a drive side view.

Usage: python3 scripts/rig_action.py <vehicle-id> [<vehicle-id> ...]

The original side art is copied to scripts/rig_source/ on first use. The part
footprint is erased from the base side art so a moved part never leaves a
painted ghost behind it. The socket fills the hole for body-mounted parts;
open-air parts get a transparent socket.
"""

from __future__ import annotations

import math
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "static" / "art" / "drive"
OUT = ART / "actions"
SOURCE = ROOT / "scripts" / "rig_source"
OUT.mkdir(parents=True, exist_ok=True)
SOURCE.mkdir(parents=True, exist_ok=True)

# Normalized 0..1 art coordinates. Trace the moving pixels only; the wheel
# discs are subtracted automatically so no tyre travels with the part.
RIGS = {
    "lift": {
        # The blue fender sits between the upper and lower fork bars; keep it
        # out of the cutout by tracing the three yellow pieces separately.
        "polygons": [
            [(0.772, 0.652), (0.848, 0.652), (0.848, 0.682), (0.772, 0.682)],
            [(0.808, 0.678), (0.848, 0.678), (0.848, 0.828), (0.808, 0.828)],
            [(0.760, 0.770), (0.825, 0.770), (0.825, 0.840), (0.760, 0.840)],
            [(0.845, 0.782), (0.978, 0.782), (0.978, 0.808), (0.845, 0.808)],
            [(0.845, 0.805), (0.988, 0.805), (0.988, 0.828), (0.845, 0.828)],
        ],
        # Key the cutout to the yellow paint so the blue tyre/fender behind
        # the lower mount stays put. No wheel-disc subtraction is needed.
        "subtract_wheels": False,
        "part_key": {
            "r_min": 60, "g_min": 40, "b_max": 160,
            "r_minus_b": 10, "g_minus_b": 5,
        },
        # The forks hang over open air, so there is no body behind them.
        "socket_polygons": None,
        "pivot": (0.828, 0.740),
        "active": {"dx": 0.0, "dy": -0.18, "angle": 0.0},
        "icon_box": (0.772, 0.652, 0.988, 0.828),
        "wheels": [(0.213, 0.778, 0.258), (0.684, 0.779, 0.258)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "munch": {
        "polygons": [[(0.020, 0.080), (0.590, 0.080), (0.590, 0.560), (0.020, 0.560)]],
        "socket_polygons": [[(0.200, 0.420), (0.590, 0.420), (0.590, 0.560), (0.200, 0.560)]],
        "pivot": (0.580, 0.550),
        "active": {"dx": 0.0, "dy": 0.0, "angle": 30.0},
        "icon_box": (0.020, 0.080, 0.590, 0.560),
        "wheels": [(0.250, 0.800, 0.300), (0.750, 0.800, 0.300)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "rubble": {
        "polygons": [[(0.020, 0.120), (0.600, 0.120), (0.600, 0.560), (0.020, 0.560)]],
        "socket_polygons": [[(0.050, 0.400), (0.600, 0.400), (0.600, 0.560), (0.050, 0.560)]],
        "pivot": (0.050, 0.530),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -30.0},
        "icon_box": (0.020, 0.120, 0.600, 0.560),
        "wheels": [(0.250, 0.800, 0.300), (0.750, 0.800, 0.300)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "swirl": {
        "polygons": [[(0.10, 0.12), (0.50, 0.06), (0.64, 0.20), (0.64, 0.45),
                       (0.52, 0.62), (0.25, 0.66), (0.08, 0.50), (0.06, 0.28)]],
        "socket_polygons": [[(0.10, 0.12), (0.50, 0.06), (0.64, 0.20), (0.64, 0.45),
                              (0.52, 0.62), (0.25, 0.66), (0.08, 0.50), (0.06, 0.28)]],
        "part_key": {"r_min": 120, "g_min": 70},
        "pivot": (0.350, 0.360),
        "active": {"dx": 0.0, "dy": 0.0, "angle": 360.0},
        "icon_box": (0.06, 0.06, 0.64, 0.66),
        "wheels": [(0.250, 0.800, 0.300), (0.750, 0.800, 0.300)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "flurry": {
        "polygons": [[(0.730, 0.480), (0.990, 0.480), (0.990, 0.750), (0.730, 0.750)]],
        "socket_polygons": [[(0.730, 0.520), (0.820, 0.520), (0.820, 0.700), (0.730, 0.700)]],
        "part_key": {"r_min": 120, "g_min": 80, "b_max": 100, "r_minus_b": 40, "g_minus_b": 20},
        "pivot": (0.780, 0.550),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -15.0},
        "icon_box": (0.730, 0.480, 0.990, 0.750),
        "wheels": [(0.233, 0.750, 0.270), (0.677, 0.750, 0.270)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "hook": {
        "polygons": [[(0.050, 0.020), (0.820, 0.020), (0.820, 0.280), (0.050, 0.280)],
                      [(0.050, 0.220), (0.130, 0.220), (0.130, 0.520), (0.050, 0.520)]],
        "socket_polygons": [[(0.080, 0.220), (0.200, 0.220), (0.200, 0.280), (0.080, 0.280)]],
        "part_key": {"b_min": 70, "r_max": 200, "g_min": 60},
        "pivot": (0.120, 0.250),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -20.0},
        "icon_box": (0.020, 0.200, 0.260, 0.520),
        "wheels": [(0.255, 0.750, 0.270), (0.766, 0.750, 0.270)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "rumble": {
        "new_art": "stop_sign",
        "polygons": [],
        "socket_polygons": None,
        "pivot": (0.120, 0.420),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -90.0},
        "icon_box": (0.010, 0.280, 0.140, 0.440),
        "wheels": [],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "spark": {
        "polygons": [[(0.040, 0.000), (0.600, 0.000), (0.600, 0.100), (0.040, 0.100)]],
        "socket_polygons": [[(0.040, 0.000), (0.600, 0.000), (0.600, 0.100), (0.040, 0.100)]],
        "pivot": (0.060, 0.100),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -15.0},
        "icon_box": (0.020, 0.000, 0.500, 0.110),
        "wheels": [(0.280, 0.790, 0.230), (0.743, 0.791, 0.230)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "rev": {
        "polygons": [[(0.010, 0.080), (0.150, 0.080), (0.150, 0.240), (0.010, 0.240)]],
        "socket_polygons": [[(0.010, 0.080), (0.150, 0.080), (0.150, 0.240), (0.010, 0.240)]],
        "pivot": (0.130, 0.180),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -15.0},
        "icon_box": (0.000, 0.060, 0.170, 0.260),
        "wheels": [(0.232, 0.614, 0.238), (0.792, 0.624, 0.240)],
        "socket_top": "#46545f",
        "socket_bottom": "#232c34",
        "socket_edge": "#7a8b96",
    },
    "grumble": {"icon_only": (0.180, 0.660, 0.440, 0.920)},
    "sarge": {"icon_only": (0.200, 0.100, 0.400, 0.300)},
    "taxi": {"icon_only": (0.420, 0.000, 0.600, 0.160)},
    "splash": {"icon_only": (0.000, 0.030, 0.140, 0.300)},
    "clover": {"icon_only": (0.600, 0.000, 0.700, 0.300)},

    "siren": {"icon_only": (0.370, 0.150, 0.560, 0.270)},
    "bumble": {
        "polygons": [[(0.620, 0.250), (0.760, 0.250), (0.760, 0.600), (0.620, 0.600)]],
        "socket_polygons": [[(0.620, 0.250), (0.760, 0.250), (0.760, 0.600), (0.620, 0.600)]],
        "pivot": (0.620, 0.300),
        "active": {"dx": -0.05, "dy": 0.0, "angle": 0.0},
        "icon_box": (0.600, 0.230, 0.780, 0.620),
        "wheels": [(0.212, 0.860, 0.185), (0.765, 0.861, 0.185)],
        "socket_top": "#46545f", "socket_bottom": "#232c34", "socket_edge": "#7a8b96",
    },
    "scoop": {
        "polygons": [[(0.300, 0.200), (0.600, 0.200), (0.600, 0.320), (0.300, 0.320)]],
        "socket_polygons": [[(0.300, 0.200), (0.600, 0.200), (0.600, 0.320), (0.300, 0.320)]],
        "pivot": (0.300, 0.200),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -55.0},
        "icon_box": (0.340, 0.000, 0.500, 0.160),
        "wheels": [(0.304, 0.830, 0.185), (0.725, 0.830, 0.185)],
        "socket_top": "#46545f", "socket_bottom": "#232c34", "socket_edge": "#7a8b96",
    },
    "patch": {
        "polygons": [[(0.520, 0.250), (0.620, 0.250), (0.620, 0.550), (0.520, 0.550)]],
        "socket_polygons": [[(0.520, 0.250), (0.620, 0.250), (0.620, 0.550), (0.520, 0.550)]],
        "pivot": (0.520, 0.300),
        "active": {"dx": -0.05, "dy": 0.0, "angle": 0.0},
        "icon_box": (0.080, 0.180, 0.200, 0.350),
        "wheels": [(0.232, 0.832, 0.205), (0.777, 0.830, 0.205)],
        "socket_top": "#46545f", "socket_bottom": "#232c34", "socket_edge": "#7a8b96",
    },
    "doze": {
        "polygons": [[(0.000, 0.420), (0.130, 0.420), (0.130, 0.720), (0.000, 0.720)]],
        "socket_polygons": [[(0.000, 0.420), (0.130, 0.420), (0.130, 0.720), (0.000, 0.720)]],
        "pivot": (0.120, 0.520),
        "active": {"dx": 0.0, "dy": 0.0, "angle": 15.0},
        "icon_box": (0.000, 0.400, 0.150, 0.740),
        "wheels": [(0.316, 0.681, 0.228), (0.690, 0.694, 0.222)],
        "socket_top": "#46545f", "socket_bottom": "#232c34", "socket_edge": "#7a8b96",
    },
    "roam": {
        "polygons": [[(0.120, 0.060), (0.820, 0.060), (0.820, 0.200), (0.120, 0.200)]],
        "socket_polygons": [[(0.120, 0.060), (0.820, 0.060), (0.820, 0.200), (0.120, 0.200)]],
        "pivot": (0.500, 0.130),
        "active": {"dx": 0.0, "dy": -0.10, "angle": 0.0},
        "icon_box": (0.100, 0.040, 0.840, 0.220),
        "wheels": [(0.250, 0.822, 0.204), (0.746, 0.823, 0.196)],
        "socket_top": "#46545f", "socket_bottom": "#232c34", "socket_edge": "#7a8b96",
    },
    "gulp": {
        "polygons": [[(0.000, 0.040), (0.400, 0.040), (0.400, 0.520), (0.000, 0.520)]],
        "socket_polygons": [[(0.300, 0.250), (0.400, 0.250), (0.400, 0.350), (0.300, 0.350)]],
        "pivot": (0.360, 0.220),
        "active": {"dx": 0.0, "dy": 0.0, "angle": -15.0},
        "icon_box": (0.000, 0.050, 0.300, 0.500),
        "wheels": [(0.255, 0.708, 0.250), (0.745, 0.708, 0.250)],
        "socket_top": "#46545f", "socket_bottom": "#232c34", "socket_edge": "#7a8b96",
    },
}


def polygon_mask(size, polygons):
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    for points in polygons:
        draw.polygon([(x * size[0], y * size[1]) for x, y in points], fill=255)
    return mask


def subtract_wheels(mask, wheels, size):
    draw = ImageDraw.Draw(mask)
    for x, y, wheel_size in wheels:
        radius = wheel_size * size[0] / 2
        cx, cy = x * size[0], y * size[1]
        draw.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=0)
    return mask


def hex_rgb(value):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def key_mask(image, key):
    pixels = np.array(image)
    r, g, b, a = (pixels[:, :, i] for i in range(4))
    keep = (
        (r >= key.get("r_min", 0)) &
        (r <= key.get("r_max", 255)) &
        (g >= key.get("g_min", 0)) &
        (b <= key.get("b_max", 255)) &
        (b >= key.get("b_min", 0)) &
        ((r.astype(int) - b.astype(int)) >= key.get("r_minus_b", -255)) &
        ((g.astype(int) - b.astype(int)) >= key.get("g_minus_b", -255)) &
        (a > 40)
    )
    return Image.fromarray((keep * 255).astype("uint8"))


def vertical_gradient(size, top, bottom):
    image = Image.new("RGBA", size)
    draw = ImageDraw.Draw(image)
    top_rgb, bottom_rgb = hex_rgb(top), hex_rgb(bottom)
    for y in range(size[1]):
        t = y / max(1, size[1] - 1)
        color = tuple(round(top_rgb[i] + (bottom_rgb[i] - top_rgb[i]) * t) for i in range(3))
        draw.line([(0, y), (size[0], y)], fill=(*color, 255))
    return image


def source_for(vehicle_id):
    source_path = SOURCE / f"{vehicle_id}-side.webp"
    if not source_path.exists():
        shutil.copyfile(ART / f"{vehicle_id}-side.webp", source_path)
    return Image.open(source_path).convert("RGBA")


def build_stop_sign(vehicle_id, entry):
    size = (1200, 800)
    part = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(part)
    pivot = (entry["pivot"][0] * size[0], entry["pivot"][1] * size[1])
    centre = (72, 272)
    draw.line([pivot, centre], fill=(88, 94, 102, 255), width=7)
    radius = 62
    points = []
    for i in range(8):
        angle = (math.pi / 4) * i + math.pi / 8
        points.append((centre[0] + radius * math.cos(angle), centre[1] + radius * math.sin(angle)))
    draw.polygon(points, fill=(214, 58, 47, 255), outline=(247, 242, 224, 255))
    draw.line(points + [points[0]], fill=(247, 242, 224, 255), width=5)
    draw.ellipse([pivot[0] - 8, pivot[1] - 8, pivot[0] + 8, pivot[1] + 8], fill=(240, 190, 70, 255))
    part.save(OUT / f"{vehicle_id}-part.webp", quality=92, method=6)
    socket = Image.new("RGBA", size, (0, 0, 0, 0))
    socket.save(OUT / f"{vehicle_id}-socket.webp", quality=90, method=6)
    box = entry["icon_box"]
    crop = part.crop((round(box[0] * size[0]), round(box[1] * size[1]),
                      round(box[2] * size[0]), round(box[3] * size[1])))
    bbox = crop.getbbox()
    if bbox:
        crop = crop.crop(bbox)
    crop.thumbnail((108, 108), Image.LANCZOS)
    icon = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    icon.alpha_composite(crop, ((128 - crop.width) // 2, (128 - crop.height) // 2))
    icon.save(OUT / f"{vehicle_id}-icon.webp", quality=92, method=6)
    print(f"{vehicle_id}: new stop-sign layer written; pivot={entry['pivot']} active={entry['active']}")


def build_icon_only(vehicle_id, entry):
    image = Image.open(ART / f"{vehicle_id}-side.webp").convert("RGBA")
    box = entry["icon_only"]
    crop = image.crop((round(box[0] * image.width), round(box[1] * image.height),
                       round(box[2] * image.width), round(box[3] * image.height)))
    bbox = crop.getbbox()
    if bbox:
        crop = crop.crop(bbox)
    crop.thumbnail((108, 108), Image.LANCZOS)
    icon = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    icon.alpha_composite(crop, ((128 - crop.width) // 2, (128 - crop.height) // 2))
    icon.save(OUT / f"{vehicle_id}-icon.webp", quality=92, method=6)
    print(f"{vehicle_id}: icon-only action icon written")


def rig(vehicle_id):
    entry = RIGS[vehicle_id]
    if entry.get("icon_only"):
        build_icon_only(vehicle_id, entry)
        return
    if entry.get("new_art") == "stop_sign":
        build_stop_sign(vehicle_id, entry)
        return
    base = source_for(vehicle_id)
    size = base.size
    part_mask = polygon_mask(size, entry["polygons"])
    if entry.get("subtract_wheels", True):
        part_mask = subtract_wheels(part_mask, entry["wheels"], size)
    if entry.get("part_key"):
        part_mask = ImageChops.multiply(part_mask, key_mask(base, entry["part_key"]))
    feather = part_mask.filter(ImageFilter.GaussianBlur(1.2))

    part = base.copy()
    part.putalpha(ImageChops.multiply(base.getchannel("A"), feather))
    part.save(OUT / f"{vehicle_id}-part.webp", quality=92, method=6)

    # Erase the footprint from the base so a moved part leaves nothing behind.
    erase_mask = part_mask.filter(ImageFilter.MaxFilter(3)).point(lambda v: 255 - v)
    patched = base.copy()
    patched.putalpha(ImageChops.multiply(base.getchannel("A"), erase_mask))
    patched.save(ART / f"{vehicle_id}-side.webp", quality=90, method=6)

    socket_polygons = entry.get("socket_polygons")
    socket = Image.new("RGBA", size, (0, 0, 0, 0))
    if socket_polygons:
        socket_mask = subtract_wheels(polygon_mask(size, socket_polygons), entry["wheels"], size)
        socket_mask = socket_mask.filter(ImageFilter.MaxFilter(5))
        # The cavity must sit inside the part's opaque pixels, or it would be
        # visible at rest as a grey rectangle under a thin beam.
        part_alpha = part.getchannel("A").point(lambda v: 255 if v > 120 else 0)
        part_alpha = part_alpha.filter(ImageFilter.MinFilter(3))
        socket_mask = ImageChops.multiply(socket_mask, part_alpha)
        gradient = vertical_gradient(size, entry["socket_top"], entry["socket_bottom"])
        edge = ImageDraw.Draw(gradient)
        for points in socket_polygons:
            scaled = [(x * size[0], y * size[1]) for x, y in points]
            edge.line(scaled + [scaled[0]], fill=(*hex_rgb(entry["socket_edge"]), 255), width=3)
        socket.paste(gradient, (0, 0), socket_mask)
    socket.save(OUT / f"{vehicle_id}-socket.webp", quality=90, method=6)

    box = entry["icon_box"]
    crop = part.crop((
        round(box[0] * size[0]), round(box[1] * size[1]),
        round(box[2] * size[0]), round(box[3] * size[1]),
    ))
    bbox = crop.getbbox()
    if bbox:
        crop = crop.crop(bbox)
    crop.thumbnail((108, 108), Image.LANCZOS)
    icon = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    icon.alpha_composite(crop, ((128 - crop.width) // 2, (128 - crop.height) // 2))
    icon.save(OUT / f"{vehicle_id}-icon.webp", quality=92, method=6)

    print(
        f"{vehicle_id}: part/socket/icon written; pivot={entry['pivot']} "
        f"active={entry['active']}"
    )


if __name__ == "__main__":
    ids = sys.argv[1:] or list(RIGS)
    for vehicle_id in ids:
        rig(vehicle_id)
