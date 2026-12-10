# Monster Wash — art provenance

**Created:** 2026-12-04
**Model:** FLUX.2-klein 4B, 8-bit MLX, via the local `flux2-klein-mlx-studio` mflux engine.
**Sampling:** 4 steps, guidance 1.0.
**Status:** Original work created for Monster Wash. Not traced from or derived from the reference frames. No show characters, logos or lettering are present.

## Background (original farm, superseded 2026-12-05)

- Seed: 4242
- Source: 768×1344 PNG, 9:16
- Output: `background.webp`, 1080×1920, 249 KB
- Prompt:

> Vertical 9:16 children's storybook illustration, spooky-but-friendly Halloween farm at night. Deep indigo sky, huge glowing cream full moon top center, thin painted clouds, crooked blue-grey wooden barn on the left with warm glowing windows, tall wooden windmill behind, bare twisted trees with friendly carved smiling faces, wooden fence, grinning jack-o'-lanterns, fireflies, muddy wash bay in the lower center with a metal drain grate and wet reflections, a blank hanging wooden sign board on the right with no lettering. Painted gouache texture, visible soft brush strokes, rich teal and indigo shadows, warm amber highlights, cinematic rim light. All key props inside the central 60% width and 70% height. No people, no vehicles, no text, no letters, no logos. Leave the center bottom clear.

## Grumble

- Seed: 707
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `truck.webp`, 1200×800 transparent canvas, 100 KB
- Mask: `truck-mask.png`, 1200×800 white silhouette with alpha, 20 KB
- Prompt:

> Original children's book character: a friendly rusty monster truck named Grumble, three-quarter side view facing left, full body, six oversized chunky wheels with muddy treads, squat rust-gold and teal patchwork body, small antlers, jagged metal tooth grille, empty dark windshield pane with no eye and no face, stubby exhaust pipe, scratches and dents, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground shadow, no text, no logos, no people, centered with generous margin, cute not scary.

The generator returned a four-wheel pickup rather than a six-wheel rig; the four-wheel version was approved at the art gate. The windshield is empty; there is no eye or face.

## Processing

```bash
# Background: cover-crop to 9:16 and compress
magick background-flux.png -resize '1080x1920^' -gravity center -extent 1080x1920 -strip -quality 84 background.webp

# Truck: key the magenta field, trim, erode 2px of fringe, fit to 1200×800
magick truck-flux.png -fuzz 30% -transparent '#EF06A1' -trim +repage truck-cut.png
magick truck-cut.png -alpha extract -threshold 50% -morphology Erode Diamond:2 mask-a.png
magick truck-cut.png mask-a.png -alpha off -compose CopyOpacity -composite truck-cut4.png
magick truck-cut4.png -resize 1160x760 -background none -gravity center -extent 1200x800 \
  -define webp:alpha-quality=100 -quality 88 truck.webp

# White silhouette mask from the final alpha
magick truck.webp -alpha extract /tmp/mw-alpha.png
magick -size 1200x800 xc:white /tmp/mw-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip truck-mask.png
```

Raw generations are intentionally kept out of the build under `.scratch/monster-wash/`.

## Wash bay — fire station (2026-12-05, superseded)

- Seed: 5151
- Source: 768×1344 PNG, 9:16
- Output: `background.webp`, 1080×1920, 262 KB
- Prompt:

> Vertical 9:16 children's storybook illustration, spooky-but-friendly Halloween fire station at night. Deep indigo sky, huge glowing cream full moon top center, thin painted clouds, a crooked red-brick firehouse on the left with a tall arched engine door, warm glowing windows and a brass bell, a wooden hose-drying tower behind with a fire bell, a brass fire hydrant, grinning jack-o'-lanterns, friendly carved trees, fireflies, a muddy wash bay in the lower center with a metal drain grate and wet reflections, a blank hanging wooden sign board on the right with no lettering. Painted gouache texture, visible soft brush strokes, rich teal and indigo shadows, warm amber highlights, cinematic rim light. All key props inside the central 60% width and 70% height. No people, no vehicles, no text, no letters, no logos. Leave the center bottom clear.

This replaces the original barn background as the wash bay. Same world, same moon and jack-o'-lanterns, now a fire station so the second vehicle has a home.

```bash
magick bg-firestation-flux.png -resize '1080x1920^' -gravity center -extent 1080x1920 -strip -quality 84 background.webp
```

## Spark

- Seed: 820
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `spark.webp`, 1200×800 transparent canvas, 166 KB
- Mask: `spark-mask.png`, 1200×800 white silhouette with alpha, 40 KB
- Prompt:

> Original children's book character: a friendly monster FIRE ENGINE, unmistakably a classic fire truck, three-quarter side view facing left, full body, long bright scarlet-red body, cream-white roof, a wide cream stripe along the side, chrome front bumper, tall chrome grille, big round headlights, a long silver extension ladder mounted along the whole roof, a red-and-chrome beacon light bar on the cab roof, a large brass fire bell, a coiled white fire hose with a big brass nozzle on the side, four oversized chunky dark tires with red hubs, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no logos, no people, centered with generous margin, cute not scary. Classic American pumper, boxy water tank body behind the cab, equipment compartments with chrome latches.

This is Spark, the second washable vehicle. Grumble remains the four-wheel pickup; Spark is a distinctly longer, boxier pumper with a chrome ladder, beacons and hose reel so the fire-truck read survives at small sizes. The windshield is empty; there is no eye or face.

```bash
# Key the flat magenta, trim, erode 2px of fringe, drop key flecks, fit to 1200×800.
# (Python/Pillow: flood key from the four corners, 2px alpha erode, fit 1160×760.)
magick spark.webp -alpha extract /tmp/mw-spark-alpha.png
magick -size 1200x800 xc:white /tmp/mw-spark-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip spark-mask.png
```

## Siren

- Seed: 910
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `siren.webp`, 1200×800 transparent canvas, 103 KB
- Mask: `siren-mask.png`, 1200×800 white silhouette with alpha, 29 KB
- Prompt:

> Original children's book character: a friendly monster POLICE CAR, unmistakably a classic American police sedan, four-door saloon car, long enclosed passenger cabin with two side windows, a closed rear trunk with a flat lid, absolutely no pickup bed, no truck bed, no cargo bed, no open rear. Three-quarter side view facing left, full body, four oversized chunky wheels with dark treads, black body with a cream-white roof and cream-white front and rear doors, the classic black-and-white police sedan, a big glowing red-and-blue police light bar on the roof, chrome front bumper and tall chrome grille, big round headlights, a chrome spotlight beside the windshield, a star-shaped police badge on the front door with no lettering, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no logos, no people, centered with generous margin, cute not scary.

The first police batch came back as police pickups, which read as trucks rather than cruisers and duplicated Grumble's silhouette. The explicit four-door sedan and closed-trunk wording produced this version; it was the approved pick because the black-and-white livery, roof light bar and star badge read at card size.

```bash
# Key the flat magenta (tolerance 90), drop the tinted cast shadow in the lower
# band, erode 2px of fringe, trim, fit to 1160×630, then bottom-align with a
# 20px margin so the wheels meet the scene's painted shadow.
magick siren.webp -alpha extract /tmp/mw-siren-alpha.png
magick -size 1200x800 xc:white /tmp/mw-siren-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip siren-mask.png
```

## Wash bay — Monster Motors (2026-12-05)

- Seed: 6101
- Source: 768×1344 PNG, 9:16
- Output: `background.webp`, 1080×1920, 184 KB
- Prompt:

> Vertical 9:16 children's storybook illustration, spooky-but-friendly Halloween drive-in car wash at night. Deep indigo sky, huge glowing cream full moon top center, thin painted clouds, a crooked retro mint-green and cream service station on the left with a big open garage bay, warm glowing windows, two old-fashioned gas pumps, a soft blue brush-roller arch over the wash pad, hanging wooden buckets, checkerboard tiles, grinning jack-o'-lanterns, fireflies, a wet wash pad in the lower center with a metal drain grate and soapy reflections, a blank hanging wooden sign on the right with no lettering. Painted gouache texture, visible soft brush strokes, rich teal and indigo shadows, warm amber highlights, cinematic rim light. All key props inside the central 60% width and 70% height. No people, no vehicles, no text, no letters, no logos. Leave the center bottom clear.

Chosen from three proposals (service station, waterfall grotto, harbor). The
checkered forecourt sits at the vehicle stage, the brush arch frames the right
side, and the drain anchors the foreground under the tool dock.

```bash
magick bg-proposal-motors-flux.png -resize '1080x1920^' -gravity center -extent 1080x1920 -strip -quality 84 background.webp
```

## Bumble

- Seed: 1101
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `bumble.webp`, 1200×800 transparent canvas, 115 KB
- Mask: `bumble-mask.png`, 1200×800 white silhouette with alpha, 31 KB
- Prompt:

> Original children's book character: a friendly monster CITY BUS, unmistakably a city bus, long boxy passenger body, three-quarter side view facing left, full body, a row of big side windows, a folding front door and a rear door, a large empty windshield pane with no eye and no face, a blank destination sign above the windshield with no lettering, four oversized chunky wheels with dark treads, deep teal body with a cream roof and a warm coral beltline stripe, chrome front and rear bumpers, big round headlights, a small roof vent, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no logos, no people, centered with generous margin, cute not scary.

Chosen over a butter-yellow shuttle and a chibi short bus: the long teal body,
blank destination sign and window row read as a city bus at card size. The
model's cast shadow was dropped; the art is bottom-aligned with a 20px margin
so the wheels meet the scene shadow.

```bash
magick bumble.webp -alpha extract /tmp/mw-bumble-alpha.png
magick -size 1200x800 xc:white /tmp/mw-bumble-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip bumble-mask.png
```

## Scoop

- Seed: 1201
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `scoop.webp`, 1200×800 transparent canvas, 81 KB
- Mask: `scoop-mask.png`, 1200×800 white silhouette with alpha, 29 KB
- Prompt:

> Original children's book character: a friendly monster ICE CREAM TRUCK, unmistakably an ice cream van, three-quarter side view facing left, full body, boxy step-van body, a big open serving window on the side with a striped awning, a giant soft-serve ice cream cone mounted on the roof, a small menu board with no lettering, colorful bunting, four oversized chunky wheels with dark treads, chrome front bumper, big round headlights, cream body with pastel pink and mint panels and a pink-and-white striped awning, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no logos, no people, centered with generous margin, cute not scary.

Chosen over a mint-green van and a chibi short van: the cream-and-pink body is
distinct from every other vehicle in the garage, and the serving window, awning
and roof cone read as an ice cream truck at card size. The cone makes the art
height-limited, so the van is narrower on the stage than the trucks; it is
bottom-aligned to meet the scene shadow.

```bash
magick scoop.webp -alpha extract /tmp/mw-scoop-alpha.png
magick -size 1200x800 xc:white /tmp/mw-scoop-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip scoop-mask.png
```

## Patch

- Seed: 1301
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `patch.webp`, 1200×800 transparent canvas, 100 KB
- Mask: `patch-mask.png`, 1200×800 white silhouette with alpha, 31 KB
- Prompt:

> Original children's book character: a friendly monster AMBULANCE, unmistakably an ambulance, three-quarter side view facing left, full body, boxy van with a tall rear patient compartment, cream-white body with a wide red stripe and red fenders, a red-and-white light bar, a big red medical cross symbol on the side and hood with no lettering, a red emergency light bar on the roof, a large empty dark windshield pane with no eye and no face, chrome front bumper and grille, big round headlights, four oversized chunky wheels with dark treads, side windows and rear doors, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

Chosen over a red/cream van and a chibi version: the cream body, wide red
stripe, large side cross and roof light bar read as an ambulance at card size.
The model's cast shadow was dropped; the art is bottom-aligned so the wheels
meet the scene shadow.

```bash
magick patch.webp -alpha extract /tmp/mw-patch-alpha.png
magick -size 1200x800 xc:white /tmp/mw-patch-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip patch-mask.png
```

## Sarge

- Seed: 1401
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `sarge.webp`, 1200×800 transparent canvas, 131 KB
- Mask: `sarge-mask.png`, 1200×800 white silhouette with alpha, 36 KB
- Prompt:

> Original children's book character: a friendly monster ARMY TRUCK, unmistakably a military cargo truck, three-quarter side view facing left, full body, angular cab with a flat windshield, a long cargo bed covered by a canvas tarp with rounded ribs and straps, a white five-point star insignia on the door with no lettering, a spare tire mounted on the side, jerry cans, a sturdy front bumper with tow hooks, six oversized chunky wheels with knobby treads, olive-drab green body with a cream canvas tarp and black fenders, a big empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

Chosen over a desert-sand truck and a chibi version: the cream tarp against
olive paint, the white star, spare tire and six wheels read as an army truck
immediately. Bottom-aligned to meet the scene shadow.

```bash
magick sarge.webp -alpha extract /tmp/mw-sarge-alpha.png
magick -size 1200x800 xc:white /tmp/mw-sarge-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip sarge-mask.png
```

## Rubble

- Seed: 1502
- Source: 1216×832 PNG, 3:2, flat magenta field
- Output: `rubble.webp`, 1200×800 transparent canvas, 133 KB
- Mask: `rubble-mask.png`, 1200×800 white silhouette with alpha, 36 KB
- Prompt:

> Original children's book character: a friendly monster DUMP TRUCK, unmistakably a big yellow construction work truck, three-quarter side view facing left, full body, tall angular cab, a large empty steel dump bed with a raised front shield, huge chunky tires with deep treads, a construction beacon on the roof, a chrome grille, a sturdy bumper with tow hooks, mud flaps, golden-yellow body with black-and-yellow hazard stripes on the rear bumper, a big empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

Chosen over a plain-yellow dump truck and a chibi version: the hazard stripes,
beacon and dark bed interior separate it from Sarge while keeping the yellow
work-truck read. Bottom-aligned to meet the scene shadow.

```bash
magick rubble.webp -alpha extract /tmp/mw-rubble-alpha.png
magick -size 1200x800 xc:white /tmp/mw-rubble-alpha.png -alpha off -compose CopyOpacity -composite \
  -strip rubble-mask.png
```

## Drive backdrop — the road out of Monster Motors (2026-12-05, superseded by Cardboard Rally)

- Seed: 1602
- Source: 768×1344 PNG, 9:16
- Output: `/art/drive/road.webp`, 1080×1920, 149 KB
- Prompt:

> Vertical 9:16 children's storybook illustration, a night countryside road at the edge of a small roadside service station. Deep indigo sky, a huge glowing cream full moon top center, thin painted clouds, rolling dark-teal hills, a crooked mint-green service station with warm glowing windows and one old gas pump in the middle distance, a completely plain blank blue fascia board with absolutely no lettering, bare twisted trees with friendly carved smiles, a wooden fence, grinning jack-o'-lanterns, fireflies, a wide empty asphalt road sweeping from the lower foreground toward the hills. The horizon and road meet at about 60% of the image height. Painted gouache texture, visible soft brush strokes, rich teal and indigo shadows, warm amber highlights, cinematic rim light. No vehicles, no people, no text, no letters, no words, no logos. Leave the lower center clear.

This is the painted backdrop for the drive mode. The service station fascia is
deliberately blank; the road meets the canvas terrain at about the same height,
so the near ground can be drawn over the painted far ground.

```bash
magick drive-road-flux.png -resize '1080x1920^' -gravity center -extent 1080x1920 -strip -quality 84 road.webp
```


## Drive world — Cardboard Rally (2026-12-05)

- Seed: 1801
- Source: 768×1344 PNG, 9:16
- Output: `/art/drive/cardboard.webp`, 1080×1920, 82 KB
- Prompt:

> Vertical 9:16 handmade cardboard diorama of a nighttime monster truck rally. Corrugated cardboard road, layered construction-paper hills, tiny paper trees, wooden block ramps, string lights, cotton-wool clouds, cut-paper moon, visible seams, tape, pins and paint, stop-motion craft aesthetic, deep indigo sky, warm amber lanterns. Horizon at 60%, lower center clear, no vehicles, no people, no text, no logos.

Chosen from three drive prototypes (Storybook Night Drive, Cardboard Rally,
Neon Wet Highway). The near ground is drawn in canvas as corrugated card with
construction-paper surface tints, printed lane marks, tape and paper trees.

```bash
magick lab-cardboard-flux.png -resize '1080x1920^' -gravity center -extent 1080x1920 -strip -quality 84 cardboard.webp
```

## Drive side views — Cardboard Rally (2026-12-05)

The wash keeps the 3/4 cutouts; the drive uses new side-profile art so the
vehicles face right in a side-scroller and the wheels can spin as separate
overlays. Seeds and files:

| Vehicle | Seed | File |
|---|---|---|
| Grumble | 1702 | `/art/drive/grumble-side.webp` |
| Spark | 1710 | `/art/drive/spark-side.webp` |
| Siren | 1711 (flipped to face right) | `/art/drive/siren-side.webp` |
| Bumble | 1712 | `/art/drive/bumble-side.webp` |
| Scoop | 1713 | `/art/drive/scoop-side.webp` |
| Patch | 1714 (flipped to face right) | `/art/drive/patch-side.webp` |
| Sarge | 1715 | `/art/drive/sarge-side.webp` |
| Rubble | 1716 | `/art/drive/rubble-side.webp` |

Shared prompt (each vehicle's description and wheel count filled in):

> Original children's book character: {description}, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, {two or three} big circular wheels, {body details}, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

Processed with the same flood-key, shadow cleanup, 2px alpha erode and fit to
1200×800, bottom-aligned with a 20px margin. Siren and Patch were mirrored to
face right. Wheel centres are recorded per vehicle in
`src/lib/monster-wash/config.js`; the wheels are separate DOM overlays so they
spin with speed.


## Lore vehicle — Cabby the monster taxi (2026-12-06)

A ninth garage vehicle. The wash uses a 3/4 cutout; the drive uses a mirrored
side view so Cabby faces right.

### Wash cutout

- Seed: 1721
- Source: 1216×832 PNG, flat magenta field
- Output: `/art/monster-wash/taxi.webp`, 1200×800
- Mask: `/art/monster-wash/taxi-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster TAXI named Cabby, unmistakably a classic yellow city taxi cab, three-quarter side view facing left, full body, four oversized chunky wheels with dark treads, golden-yellow body with a black-and-white checker band along the side, a small blank amber roof light box with no lettering, a chrome fare meter on the dash, chrome bumpers and grille, big round headlights, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1731, mirrored to face right
- Output: `/art/drive/taxi-side.webp`, 1200×800
- Wheel anchors: `x 0.226 / 0.777`, `y 0.749 / 0.754`, `size 0.21`
- Prompt:

> Original children's book character: a friendly monster TAXI named Cabby, unmistakably a classic yellow city taxi cab, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, two big circular wheels, golden-yellow body with a black-and-white checker band along the side, a small blank amber roof light box with no lettering, chrome bumpers and grille, big round headlights, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, 2px alpha erode, magenta fleck
cleanup, fit to 1200×800 with 20px margins. The side view was mirrored after
fitting. The wash mask is the cutout alpha on a white RGB layer.


## Lore vehicle — Rumble the monster bus (2026-12-06)

A yellow school bus lifted onto monster-truck tyres. The wash uses a 3/4
cutout; the drive uses a mirrored side view so Rumble faces right.

### Wash cutout

- Seed: 1740
- Output: `/art/monster-wash/rumble.webp`, 1200×800
- Mask: `/art/monster-wash/rumble-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster SCHOOL BUS named Rumble, unmistakably a classic yellow school bus, three-quarter side view facing left, full body, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, golden-yellow body with black fenders and black stripes, a row of big side windows, a folding front door, a blank destination sign above the windshield with no lettering, roof marker lights, chrome front bumper and grille, big round headlights, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1742, mirrored to face right
- Output: `/art/drive/rumble-side.webp`, 1200×800
- Wheel anchors: `x 0.227 / 0.796`, `y 0.724 / 0.729`, `size 0.25`
- Prompt:

> Original children's book character: a friendly monster SCHOOL BUS named Rumble, unmistakably a classic yellow school bus, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, two huge circular monster-truck wheels with deep knobby treads, high lifted suspension, golden-yellow body with black fenders and black stripes, a row of big side windows, a folding front door, a blank destination sign with no lettering, roof marker lights, chrome front bumper and grille, big round headlights, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, lower-band magenta shadow cleanup, 2px
alpha erode, magenta/red fringe cleanup, transparent-pixel threshold, fit to
1200×800 with 20px margins. The side view was mirrored after fitting. The wash
mask is the cutout alpha on a white RGB layer.

## Lore vehicle — Splash the monster tanker (2026-12-06)

A teal cisterna tanker on oversized monster-truck tyres.

### Wash cutout

- Seed: 1751
- Output: `/art/monster-wash/splash.webp`, 1200×800
- Mask: `/art/monster-wash/splash-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster TANKER TRUCK named Splash, unmistakably a cisterna tanker truck, three-quarter side view facing left, full body, a long cylindrical polished steel tank with ribs, a top hatch and a rear valve, a short rounded cab in warm teal and cream, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, a coiled hose and a small ladder on the tank, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1753
- Output: `/art/drive/splash-side.webp`, 1200×800
- Wheel anchors: `x 0.233 / 0.795`, `y 0.69`, `size 0.26`
- Prompt:

> Original children's book character: a friendly monster TANKER TRUCK named Splash, unmistakably a cisterna tanker truck, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, a long cylindrical polished steel tank with ribs, a top hatch and a rear valve, a short rounded cab in warm teal and cream, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, a coiled hose and a small ladder on the tank, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, lower-band shadow removal, 2px alpha
erode, magenta/red fringe cleanup, transparent-pixel threshold, fit to
1200×800 with 20px margins. The wash mask is the cutout alpha on a white RGB
layer.

## Lore vehicle — Munch the monster garbage truck (2026-12-08)

A deep-teal rear-loader with a cream compactor and oversized wheels.

### Wash cutout

- Seed: 1760
- Output: `/art/monster-wash/munch.webp`, 1200×800
- Mask: `/art/monster-wash/munch-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster GARBAGE TRUCK named Munch, unmistakably a rear-loader rubbish truck, three-quarter side view facing left, full body, deep teal-green cab and body, cream compactor and hopper at the rear, a big loading bin, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1763, mirrored to face right
- Output: `/art/drive/munch-side.webp`, 1200×800
- Wheel anchors: `x 0.264 / 0.748`, `y 0.732 / 0.72`, `size 0.27`
- Prompt:

> Original children's book character: a friendly monster GARBAGE TRUCK named Munch, unmistakably a rear-loader rubbish truck, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, deep teal-green cab and body, cream compactor and hopper at the rear, a big loading bin, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, lower-band shadow removal, 2px alpha
erode, magenta/red fringe cleanup, transparent-pixel threshold, fit to
1200×800 with 20px margins. The side view was mirrored after fitting. The wash
mask is the cutout alpha on a white RGB layer.

## Lore vehicle — Swirl the monster cement mixer (2026-12-08)

A cream-and-orange concrete mixer with a big spiral drum and monster wheels.

### Wash cutout

- Seed: 1771
- Output: `/art/monster-wash/swirl.webp`, 1200×800
- Mask: `/art/monster-wash/swirl-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster CEMENT MIXER named Swirl, unmistakably a concrete mixer truck, three-quarter side view facing left, full body, a big cream-and-orange rotating mixer drum with spiral fins on the back, a short orange cab, chrome chassis and bumper, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, big round headlights, a small ladder and chute, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1772
- Output: `/art/drive/swirl-side.webp`, 1200×800
- Wheel anchors: `x 0.225 / 0.768`, `y 0.75`, `size 0.28`
- Prompt:

> Original children's book character: a friendly monster CEMENT MIXER named Swirl, unmistakably a concrete mixer truck, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, a big cream-and-orange rotating mixer drum with spiral fins on the back, a short orange cab, chrome chassis and bumper, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, big round headlights, a small ladder and chute, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, lower-band shadow removal, 2px alpha
erode, magenta/red fringe cleanup, transparent-pixel threshold, fit to
1200×800 with 20px margins. The wash mask is the cutout alpha on a white RGB
layer.

## Lore vehicle — Hook the monster tow truck (2026-12-08)

A red wrecker with a cream flatbed, chrome crane and monster wheels.

### Wash cutout

- Seed: 1780
- Output: `/art/monster-wash/hook.webp`, 1200×800
- Mask: `/art/monster-wash/hook-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster TOW TRUCK named Hook, unmistakably a wrecker tow truck, three-quarter side view facing left, full body, bright red cab and cream flatbed, a chrome crane boom with a winch cable and a big hook at the rear, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, a warning light bar on the roof, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1782
- Output: `/art/drive/hook-side.webp`, 1200×800
- Wheel anchors: `x 0.255 / 0.766`, `y 0.75`, `size 0.27`
- Prompt:

> Original children's book character: a friendly monster TOW TRUCK named Hook, unmistakably a wrecker tow truck, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, bright red cab and cream flatbed, a chrome crane boom with a winch cable and a big hook at the rear, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, a warning light bar on the roof, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, lower-band shadow removal, 2px alpha
erode, magenta/red fringe cleanup, transparent-pixel threshold, fit to
1200×800 with 20px margins. The wash mask is the cutout alpha on a white RGB
layer.

## Lore vehicle — Clover the monster farm tractor (2026-12-08)

A green-and-yellow farm tractor on oversized wheels.

### Wash cutout

- Seed: 1790
- Output: `/art/monster-wash/clover.webp`, 1200×800
- Mask: `/art/monster-wash/clover-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster FARM TRACTOR named Clover, unmistakably a classic farm tractor, three-quarter side view facing left, full body, grassy green body with warm yellow panels and a cream roof, a tall exhaust pipe, a chunky front grille and round headlights, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, a small enclosed cab with an empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1792, mirrored to face right; the window pane was filled with dark glass
- Output: `/art/drive/clover-side.webp`, 1200×800
- Wheel anchors: `x 0.242 / 0.749`, `y 0.75`, `size 0.28`
- Prompt:

> Original children's book character: a friendly monster FARM TRACTOR named Clover, unmistakably a classic farm tractor, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, grassy green body with warm yellow panels and a cream roof, a tall exhaust pipe, a chunky front grille and round headlights, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, a small enclosed cab with an empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, dark glass window fill, lower-band
shadow removal, 2px alpha erode, fringe cleanup, fit to 1200×800 with 20px
margins, mirrored to face right. The wash mask is the cutout alpha on a white
RGB layer.

## Lore vehicle — Flurry the monster snow plow (2026-12-08)

An orange snow plow with a yellow blade and cream salt spreader.

### Wash cutout

- Seed: 1800
- Output: `/art/monster-wash/flurry.webp`, 1200×800
- Mask: `/art/monster-wash/flurry-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster SNOW PLOW named Flurry, unmistakably a snow plow truck, three-quarter side view facing left, full body, warm orange cab and cream body, a big curved yellow snow plow blade on the front, a roof beacon, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, a salt spreader at the rear, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1802, mirrored to face right
- Output: `/art/drive/flurry-side.webp`, 1200×800
- Wheel anchors: `x 0.233 / 0.677`, `y 0.75`, `size 0.27`
- Prompt:

> Original children's book character: a friendly monster SNOW PLOW named Flurry, unmistakably a snow plow truck, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, warm orange cab and cream body, a big curved yellow snow plow blade on the front, a roof beacon, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, chrome bumper and grille, big round headlights, a salt spreader at the rear, empty window pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, lower-band shadow removal, 2px alpha
erode, fringe cleanup, fit to 1200×800 with 20px margins, mirrored to face
right. The wash mask is the cutout alpha on a white RGB layer.
## Lore vehicle — Doze the monster bulldozer (2026-12-08)

A marigold wheeled bulldozer with a steel-blue blade, cream canopy and rear
ripper.

### Wash cutout

- Seed: 1811
- Output: `/art/monster-wash/doze.webp`, 1200×800
- Mask: `/art/monster-wash/doze-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster BULLDOZER named Doze, unmistakably a wheeled bulldozer, three-quarter side view facing left, full body, marigold yellow body, a wide curved steel-blue bulldozer blade at the front with a straight top edge, a cream canopy roof over an open cab, a black exhaust stack, a rear ripper tooth, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, opaque dark charcoal windshield glass with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1816, mirrored to face right
- Output: `/art/drive/doze-side.webp`, 1200×800
- Wheel anchors: `x 0.316 / 0.69`, `y 0.681 / 0.694`, `size 0.228 / 0.222`
- Ground offset: `0.86`
- Edit (2026-12-09): the rear ripper blade and its mount were removed from
  the drive side art; the rear fender tip was repainted to a smooth rounded
  end. Doze now carries only the front blade.
- Edit (2026-12-10): the front blade was split into the moving action part
  (blade, back plate and bottom lip) with a static clamp overlay, so the
  blade can scoop and dump without peeling off the mount.
- Prompt:

> Original children's book character: a friendly monster BULLDOZER named Doze, unmistakably a wheeled bulldozer, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, marigold yellow body, a wide curved steel-blue bulldozer blade at the front with a straight top edge, a cream canopy roof over an open cab, a black exhaust stack, a rear ripper tooth, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, opaque dark charcoal windshield glass with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, dark glass window fill, lower-band
shadow removal, 2px alpha erode, fringe cleanup, fit to 1200×800 with 20px
margins, mirrored to face right. The side art's ground line sits at 0.86, so
the chassis uses a matching `groundOffset`. The wash mask is the cutout alpha
on a white RGB layer.

## Lore vehicle — Roam the monster camper van (2026-12-08)

A sage-and-cream high-top camper van with an orange beltline stripe, roof
vent and monster tyres.

### Wash cutout

- Seed: 1820
- Output: `/art/monster-wash/roam.webp`, 1200×800
- Mask: `/art/monster-wash/roam-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster CAMPER VAN named Roam, unmistakably a retro camper van, three-quarter side view facing left, full body, sage green lower body and cream upper body with an orange beltline stripe, a raised cream pop-top roof, a spare wheel on the rear door, a small roof vent, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, opaque dark charcoal windshield glass with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1822, mirrored to face right
- Output: `/art/drive/roam-side.webp`, 1200×800
- Wheel anchors: `x 0.25 / 0.746`, `y 0.822 / 0.823`, `size 0.204 / 0.196`
- Prompt:

> Original children's book character: a friendly monster CAMPER VAN named Roam, unmistakably a retro camper van, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, sage green lower body and cream upper body with an orange beltline stripe, a raised cream pop-top roof, a spare wheel on the rear door, a small roof vent, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, opaque dark charcoal windshield glass with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, dark glass window fill, lower-band
shadow removal, 2px alpha erode, fringe cleanup, fit to 1200×800 with 20px
margins, mirrored to face right. The wash mask is the cutout alpha on a white
RGB layer.

## Lore vehicle — Lift the monster forklift (2026-12-08)

A sky-blue counterbalance forklift with a tall charcoal mast, yellow forks
and a black rear counterweight.

### Wash cutout

- Seed: 1813
- Output: `/art/monster-wash/lift.webp`, 1200×800
- Mask: `/art/monster-wash/lift-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster FORKLIFT named Lift, unmistakably a counterbalance forklift, three-quarter side view facing left, full body, sky blue body, a tall charcoal mast with two yellow forks at the front, a cream seat in an open cab with a dark overhead guard, a black counterweight at the rear, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1831, mirrored to face right
- Output: `/art/drive/lift-side.webp`, 1200×800
- Wheel anchors: `x 0.213 / 0.684`, `y 0.778 / 0.779`, `size 0.258`
- Prompt:

> Original children's book character: a friendly monster FORKLIFT named Lift, unmistakably a counterbalance forklift, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, sky blue body, a tall charcoal mast with two yellow forks at the front, a cream seat in an open cab with a dark overhead guard, a black counterweight at the rear, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, dark glass window fill, lower-band
shadow removal, 2px alpha erode, fringe cleanup, fit to 1200×800 with 20px
margins, mirrored to face right. The wash mask is the cutout alpha on a white
RGB layer.

## Lore vehicle — Gulp the monster leaf vacuum (2026-12-08)

A mint-green municipal leaf vacuum with a cream cab and a thick charcoal
trunk hose arching over the tank.

### Wash cutout

- Seed: 1835
- Output: `/art/monster-wash/gulp.webp`, 1200×800
- Mask: `/art/monster-wash/gulp-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster LEAF VACUUM TRUCK named Gulp, unmistakably a municipal leaf vacuum truck, three-quarter side view facing left, full body, mint-green round tank body, a cream cab, a thick charcoal ribbed hose on a rear boom curling down like an elephant trunk, round headlights, four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, opaque dark charcoal windshield glass with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1837
- Output: `/art/drive/gulp-side.webp`, 1200×800
- Wheel anchors: `x 0.255 / 0.745`, `y 0.708`, `size 0.25`
- Ground offset: `0.895`
- Prompt:

> Original children's book character: a friendly monster LEAF VACUUM TRUCK named Gulp, unmistakably a municipal leaf vacuum truck, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, mint-green round tank body, a cream cab, a thick charcoal ribbed hose on a rear boom curling down like an elephant trunk, round headlights, two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, opaque dark charcoal windshield glass with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, dark glass window fill, lower-band
shadow removal, 2px alpha erode, fringe cleanup, fit to 1200×800 with 20px
margins. The side art already faces right, so it was not mirrored. Its ground
line sits at 0.895, so the chassis uses a matching `groundOffset`. The wash
mask is the cutout alpha on a white RGB layer.

## Lore vehicle — Rev the monster race car (2026-12-08)

A low cobalt fastback race coupe with double cream stripes, an orange star
roundel and a big orange rear wing.

### Wash cutout

- Seed: 1840
- Output: `/art/monster-wash/rev.webp`, 1200×800
- Mask: `/art/monster-wash/rev-mask.png`, 1200×800 white silhouette
- Prompt:

> Original children's book character: a friendly monster STOCK CAR named Rev, unmistakably a low-slung stock car racing coupe, three-quarter side view facing left, full body, cobalt blue fastback coupe body with double cream racing stripes, a cream circle with an orange star on the door, a tall orange rear spoiler, a long hood, a closed fastback rear deck with no cargo bed, the roof sits low between four oversized chunky monster-truck tires with deep knobby treads and high lifted suspension, cut fenders, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. No ground, no floor, no cast shadow, the vehicle floats in empty space. Isolated on a perfectly flat solid magenta background (#FF00FF), no white outline, no border, no text, no letters, no words, no logos, no people, centered with generous margin, cute not scary.

### Drive side view

- Seed: 1842, mirrored to face right
- Output: `/art/drive/rev-side.webp`, 1200×800
- Wheel anchors: `x 0.232 / 0.792`, `y 0.614 / 0.624`, `size 0.238 / 0.24`
- Ground offset: `0.808`
- Prompt:

> Original children's book character: a friendly monster STOCK CAR named Rev, unmistakably a low-slung stock car racing coupe, exact 2D side view, perfect side profile facing right, 90-degree orthographic view, no perspective, no three-quarter angle, full body, cobalt blue fastback coupe body with double cream racing stripes, a tall orange rear spoiler, a long hood, a closed fastback rear deck with no cargo bed, the roof sits low between two huge circular monster-truck wheels with deep knobby treads and high lifted suspension, cut fenders, empty dark windshield pane with no eye and no face, soft painted gouache texture, warm amber rim light, deep teal shadows. Isolated on a perfectly flat solid magenta background (#FF00FF), no ground, no shadow, no text, no logos, no people, centered with generous margin, cute not scary.

### Processing

Magenta flood key, white-ring peel, dark glass window fill, lower-band
shadow removal, 2px alpha erode, fringe cleanup, fit to 1200×800 with 20px
margins, mirrored to face right. The side art's ground line sits at 0.808, so
the chassis uses a matching `groundOffset`. The wash mask is the cutout alpha
on a white RGB layer.


## Drive action rigs (final, 2026-12-09)

The drive side art has each moving footprint erased; the originals live in
`scripts/rig_source/<id>-side.webp`. The part, socket and icon live in
`static/art/drive/actions/`. The rig tool is `scripts/rig_action.py`; the JSON
below is the exact final `RIGS` source for all 21 actions (polygons, pivots,
active poses, sockets and icon crops). Parts are the opaque art inside the
traced area, including highlights and outlines; the base erase and body
sockets use that same opaque footprint. Open-air parts have a transparent
socket. Sarge's icon is a small drawn exhaust-and-smoke glyph (the side art
has no visible stack); Rumble's stop sign is new art drawn by the tool.

```json
{
  "lift": {
    "polygons": [
      [
        [
          0.7,
          0.56
        ],
        [
          0.76,
          0.56
        ],
        [
          0.76,
          0.8
        ],
        [
          0.7,
          0.8
        ]
      ],
      [
        [
          0.772,
          0.652
        ],
        [
          0.848,
          0.652
        ],
        [
          0.848,
          0.682
        ],
        [
          0.772,
          0.682
        ]
      ],
      [
        [
          0.808,
          0.678
        ],
        [
          0.848,
          0.678
        ],
        [
          0.848,
          0.828
        ],
        [
          0.808,
          0.828
        ]
      ],
      [
        [
          0.76,
          0.77
        ],
        [
          0.825,
          0.77
        ],
        [
          0.825,
          0.84
        ],
        [
          0.76,
          0.84
        ]
      ],
      [
        [
          0.845,
          0.782
        ],
        [
          0.978,
          0.782
        ],
        [
          0.978,
          0.808
        ],
        [
          0.845,
          0.808
        ]
      ],
      [
        [
          0.845,
          0.805
        ],
        [
          0.988,
          0.805
        ],
        [
          0.988,
          0.828
        ],
        [
          0.845,
          0.828
        ]
      ]
    ],
    "subtract_wheels": false,
    "part_key": {
      "r_min": 60,
      "g_min": 40,
      "b_max": 160,
      "r_minus_b": 10,
      "g_minus_b": 5
    },
    "socket_polygons": null,
    "pivot": [
      0.75,
      0.68
    ],
    "active": {
      "dx": 0.0,
      "dy": -0.18,
      "angle": 0.0
    },
    "icon_box": [
      0.772,
      0.652,
      0.988,
      0.828
    ],
    "wheels": [
      [
        0.213,
        0.778,
        0.258
      ],
      [
        0.684,
        0.779,
        0.258
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "munch": {
    "polygons": [
      [
        [
          0.02,
          0.18
        ],
        [
          0.1,
          0.1
        ],
        [
          0.34,
          0.08
        ],
        [
          0.55,
          0.1
        ],
        [
          0.59,
          0.18
        ],
        [
          0.59,
          0.55
        ],
        [
          0.02,
          0.55
        ]
      ]
    ],
    "socket_polygons": [
      [
        [
          0.02,
          0.18
        ],
        [
          0.1,
          0.1
        ],
        [
          0.34,
          0.08
        ],
        [
          0.55,
          0.1
        ],
        [
          0.59,
          0.18
        ],
        [
          0.59,
          0.55
        ],
        [
          0.02,
          0.55
        ]
      ]
    ],
    "pivot": [
      0.1,
      0.12
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": 25.0
    },
    "icon_box": [
      0.02,
      0.08,
      0.59,
      0.56
    ],
    "wheels": [
      [
        0.25,
        0.8,
        0.3
      ],
      [
        0.75,
        0.8,
        0.3
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "rubble": {
    "polygons": [
      [
        [
          0.02,
          0.5
        ],
        [
          0.06,
          0.3
        ],
        [
          0.28,
          0.16
        ],
        [
          0.5,
          0.12
        ],
        [
          0.6,
          0.18
        ],
        [
          0.6,
          0.55
        ],
        [
          0.02,
          0.55
        ]
      ]
    ],
    "socket_polygons": [
      [
        [
          0.02,
          0.5
        ],
        [
          0.06,
          0.3
        ],
        [
          0.28,
          0.16
        ],
        [
          0.5,
          0.12
        ],
        [
          0.6,
          0.18
        ],
        [
          0.6,
          0.55
        ],
        [
          0.02,
          0.55
        ]
      ]
    ],
    "pivot": [
      0.05,
      0.53
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -30.0
    },
    "icon_box": [
      0.02,
      0.12,
      0.6,
      0.56
    ],
    "wheels": [
      [
        0.25,
        0.8,
        0.3
      ],
      [
        0.75,
        0.8,
        0.3
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "swirl": {
    "polygons": [
      [
        [
          0.1,
          0.12
        ],
        [
          0.5,
          0.06
        ],
        [
          0.64,
          0.2
        ],
        [
          0.64,
          0.45
        ],
        [
          0.52,
          0.62
        ],
        [
          0.25,
          0.66
        ],
        [
          0.08,
          0.5
        ],
        [
          0.06,
          0.28
        ]
      ]
    ],
    "socket_polygons": [
      [
        [
          0.1,
          0.12
        ],
        [
          0.5,
          0.06
        ],
        [
          0.64,
          0.2
        ],
        [
          0.64,
          0.45
        ],
        [
          0.52,
          0.62
        ],
        [
          0.25,
          0.66
        ],
        [
          0.08,
          0.5
        ],
        [
          0.06,
          0.28
        ]
      ]
    ],
    "part_key": {
      "r_min": 120,
      "g_min": 70
    },
    "pivot": [
      0.35,
      0.36
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": 360.0
    },
    "icon_box": [
      0.06,
      0.06,
      0.64,
      0.66
    ],
    "wheels": [
      [
        0.25,
        0.8,
        0.3
      ],
      [
        0.75,
        0.8,
        0.3
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "flurry": {
    "polygons": [
      [
        [
          0.73,
          0.48
        ],
        [
          0.99,
          0.48
        ],
        [
          0.99,
          0.75
        ],
        [
          0.73,
          0.75
        ]
      ]
    ],
    "socket_polygons": null,
    "part_key": {
      "r_min": 120,
      "g_min": 80,
      "b_max": 100,
      "r_minus_b": 40,
      "g_minus_b": 20
    },
    "pivot": [
      0.78,
      0.55
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -15.0
    },
    "icon_box": [
      0.73,
      0.48,
      0.99,
      0.75
    ],
    "wheels": [
      [
        0.233,
        0.75,
        0.27
      ],
      [
        0.677,
        0.75,
        0.27
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "hook": {
    "polygons": [
      [
        [
          0.05,
          0.02
        ],
        [
          0.82,
          0.02
        ],
        [
          0.82,
          0.21
        ],
        [
          0.05,
          0.21
        ]
      ],
      [
        [
          0.05,
          0.2
        ],
        [
          0.13,
          0.2
        ],
        [
          0.13,
          0.52
        ],
        [
          0.05,
          0.52
        ]
      ]
    ],
    "socket_polygons": null,
    "part_key": {
      "b_min": 70,
      "r_max": 200,
      "g_min": 60
    },
    "pivot": [
      0.12,
      0.25
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -20.0
    },
    "icon_box": [
      0.02,
      0.2,
      0.26,
      0.52
    ],
    "wheels": [
      [
        0.255,
        0.75,
        0.27
      ],
      [
        0.766,
        0.75,
        0.27
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "rumble": {
    "new_art": "stop_sign",
    "polygons": [],
    "socket_polygons": null,
    "pivot": [
      0.12,
      0.42
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -90.0
    },
    "icon_box": [
      0.01,
      0.28,
      0.14,
      0.44
    ],
    "wheels": [],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "spark": {
    "polygons": [
      [
        [
          0.04,
          0.0
        ],
        [
          0.6,
          0.0
        ],
        [
          0.6,
          0.1
        ],
        [
          0.04,
          0.1
        ]
      ]
    ],
    "socket_polygons": null,
    "pivot": [
      0.06,
      0.1
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -15.0
    },
    "icon_box": [
      0.02,
      0.0,
      0.5,
      0.11
    ],
    "wheels": [
      [
        0.28,
        0.79,
        0.23
      ],
      [
        0.743,
        0.791,
        0.23
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "rev": {
    "polygons": [
      [
        [
          0.01,
          0.08
        ],
        [
          0.15,
          0.08
        ],
        [
          0.15,
          0.24
        ],
        [
          0.01,
          0.24
        ]
      ]
    ],
    "socket_polygons": null,
    "pivot": [
      0.13,
      0.18
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -15.0
    },
    "icon_box": [
      0.0,
      0.06,
      0.17,
      0.26
    ],
    "wheels": [
      [
        0.232,
        0.614,
        0.238
      ],
      [
        0.792,
        0.624,
        0.24
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "grumble": {
    "icon_only": [
      0.18,
      0.66,
      0.44,
      0.92
    ]
  },
  "sarge": {
    "icon_only": [
      0.2,
      0.1,
      0.4,
      0.3
    ]
  },
  "taxi": {
    "icon_only": [
      0.42,
      0.0,
      0.6,
      0.16
    ]
  },
  "splash": {
    "icon_only": [
      0.0,
      0.03,
      0.14,
      0.3
    ]
  },
  "clover": {
    "icon_only": [
      0.6,
      0.0,
      0.7,
      0.3
    ]
  },
  "siren": {
    "icon_only": [
      0.37,
      0.15,
      0.56,
      0.27
    ]
  },
  "bumble": {
    "polygons": [
      [
        [
          0.62,
          0.25
        ],
        [
          0.76,
          0.25
        ],
        [
          0.76,
          0.6
        ],
        [
          0.62,
          0.6
        ]
      ]
    ],
    "socket_polygons": [
      [
        [
          0.62,
          0.25
        ],
        [
          0.76,
          0.25
        ],
        [
          0.76,
          0.6
        ],
        [
          0.62,
          0.6
        ]
      ]
    ],
    "pivot": [
      0.62,
      0.3
    ],
    "active": {
      "dx": -0.05,
      "dy": 0.0,
      "angle": 0.0
    },
    "icon_box": [
      0.6,
      0.23,
      0.78,
      0.62
    ],
    "wheels": [
      [
        0.212,
        0.86,
        0.185
      ],
      [
        0.765,
        0.861,
        0.185
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "scoop": {
    "polygons": [
      [
        [
          0.3,
          0.2
        ],
        [
          0.6,
          0.2
        ],
        [
          0.6,
          0.32
        ],
        [
          0.3,
          0.32
        ]
      ]
    ],
    "socket_polygons": null,
    "pivot": [
      0.3,
      0.2
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -55.0
    },
    "icon_box": [
      0.34,
      0.0,
      0.5,
      0.16
    ],
    "wheels": [
      [
        0.304,
        0.83,
        0.185
      ],
      [
        0.725,
        0.83,
        0.185
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "patch": {
    "polygons": [
      [
        [
          0.52,
          0.25
        ],
        [
          0.62,
          0.25
        ],
        [
          0.62,
          0.55
        ],
        [
          0.52,
          0.55
        ]
      ]
    ],
    "socket_polygons": [
      [
        [
          0.52,
          0.25
        ],
        [
          0.62,
          0.25
        ],
        [
          0.62,
          0.55
        ],
        [
          0.52,
          0.55
        ]
      ]
    ],
    "pivot": [
      0.52,
      0.3
    ],
    "active": {
      "dx": -0.05,
      "dy": 0.0,
      "angle": 0.0
    },
    "icon_box": [
      0.08,
      0.18,
      0.2,
      0.35
    ],
    "wheels": [
      [
        0.232,
        0.832,
        0.205
      ],
      [
        0.777,
        0.83,
        0.205
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "doze": {
    "polygons": [
      [
        [
          0.0,
          0.46
        ],
        [
          0.06,
          0.42
        ],
        [
          0.13,
          0.44
        ],
        [
          0.13,
          0.72
        ],
        [
          0.02,
          0.72
        ]
      ]
    ],
    "socket_polygons": null,
    "pivot": [
      0.12,
      0.52
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": 15.0
    },
    "icon_box": [
      0.0,
      0.4,
      0.15,
      0.74
    ],
    "wheels": [
      [
        0.316,
        0.681,
        0.228
      ],
      [
        0.69,
        0.694,
        0.222
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "roam": {
    "polygons": [
      [
        [
          0.14,
          0.1
        ],
        [
          0.2,
          0.06
        ],
        [
          0.78,
          0.06
        ],
        [
          0.84,
          0.1
        ],
        [
          0.84,
          0.2
        ],
        [
          0.14,
          0.2
        ]
      ]
    ],
    "socket_polygons": [
      [
        [
          0.14,
          0.1
        ],
        [
          0.2,
          0.06
        ],
        [
          0.78,
          0.06
        ],
        [
          0.84,
          0.1
        ],
        [
          0.84,
          0.2
        ],
        [
          0.14,
          0.2
        ]
      ]
    ],
    "pivot": [
      0.5,
      0.13
    ],
    "active": {
      "dx": 0.0,
      "dy": -0.1,
      "angle": 0.0
    },
    "icon_box": [
      0.1,
      0.04,
      0.84,
      0.22
    ],
    "wheels": [
      [
        0.25,
        0.822,
        0.204
      ],
      [
        0.746,
        0.823,
        0.196
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  },
  "gulp": {
    "polygons": [
      [
        [
          0.0,
          0.42
        ],
        [
          0.02,
          0.24
        ],
        [
          0.1,
          0.1
        ],
        [
          0.22,
          0.05
        ],
        [
          0.34,
          0.1
        ],
        [
          0.4,
          0.2
        ],
        [
          0.34,
          0.26
        ],
        [
          0.24,
          0.18
        ],
        [
          0.16,
          0.14
        ],
        [
          0.1,
          0.24
        ],
        [
          0.08,
          0.42
        ]
      ]
    ],
    "socket_polygons": null,
    "pivot": [
      0.36,
      0.22
    ],
    "active": {
      "dx": 0.0,
      "dy": 0.0,
      "angle": -15.0
    },
    "icon_box": [
      0.0,
      0.05,
      0.3,
      0.5
    ],
    "wheels": [
      [
        0.255,
        0.708,
        0.25
      ],
      [
        0.745,
        0.708,
        0.25
      ]
    ],
    "socket_top": "#46545f",
    "socket_bottom": "#232c34",
    "socket_edge": "#7a8b96"
  }
}
```
