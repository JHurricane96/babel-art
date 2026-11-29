# Installation hardware

Recommended hardware for the four-screen wall, written in November 2026. None of it has been
tested with this software yet. Product details come from manufacturer and retailer pages; confirm
them against the current spec sheet before buying, because models and port layouts change. What
has and has not been checked is listed under [Status](#status).

## The setup

One mini PC runs one browser window and drives four identical 24-inch 1080p IPS monitors at 60 Hz.
Each monitor has its own video output on the PC.

## Why one computer

The app draws every panel in one page, from one shared simulation. A Raspberry Pi 5 has two HDMI
outputs, so four screens would need two Pis kept in step over the network. That is outside the
current design ([architecture](architecture.md)): the stateful scenes cannot be kept identical by
sharing a seed and a clock. One computer with four outputs avoids the problem. The performance
estimates in `tools/strata-lab/pi-budget/` already cover this machine (`--target 780m`).

## Computer

The PC must have **four video outputs that work at the same time**. The Ryzen 7 8845HS, 8745HS and
Ryzen 9 8945HS (Radeon 780M graphics) can drive four displays, but many mini PCs built on them wire
up only three. Count the ports that carry video, usually HDMI + DisplayPort + two USB4 ports. A
USB-C port listed as data-only or "USB 3.2" does not count.

| | Model | Chip and graphics | Video outputs | Notes |
| --- | --- | --- | --- | --- |
| Recommended | GMKtec NucBox K8 Plus | Ryzen 7 8845HS, Radeon 780M | HDMI 2.1, DisplayPort, 2× USB4 | The chip the `780m` estimates model. Quad display per GMKtec's listing. |
| Alternative | Minisforum UM890 Pro | Ryzen 9 8945HS, Radeon 780M | HDMI 2.1, DisplayPort 1.4, 2× USB4 | Up to four displays per Minisforum's store. Some retailer listings give the ports wrongly. |
| Only if the 780M is too slow | Ryzen AI 9 HX 370 mini PCs (e.g. Minisforum AI X1 Pro, Beelink SER9) | Radeon 890M | Check each model | 16 graphics compute units against the 780M's 12. Costs more. Measure the 780M first. |
| Not for this wall | Beelink SER8 | Ryzen 7 8845HS, Radeon 780M | HDMI, DisplayPort, 1× USB4 | Three displays only: its front USB-C port carries data, not video. |

- **Memory:** 32 GB as two sticks (dual channel). The graphics use system memory, and a single
  stick roughly halves the bandwidth they get. Check the configuration says dual channel.
- **Storage:** any size. The app is a static site.

## Monitors

The default layout (`makeLayout` in `shared/model.js`) assumes 531 × 299 mm of image and 6 mm
bezels: a 24.0-inch 16:9 panel. Most "24-inch" monitors are 23.8 inches, about 527 × 296 mm of
image. Enter the measured sizes and positions in Layout once the monitors are mounted (see
[Mounting](#mounting)).

What to look for, most important first:

1. **Four of the same model, bought together**, so that the panel revision, color and brightness
   match.
2. **IPS panel.** Viewers see the upper and lower rows from different angles. VA panels shift in
   contrast and color off-axis; TN panels much more.
3. **VESA 100 × 100 mount and a removable stand.** The staggered layout needs one mount per monitor.
4. **A DisplayPort input**, so the PC's USB4 ports need only a passive USB-C-to-DisplayPort cable.
5. **Thin bezels.** Most thin-bezel monitors have a thicker bottom edge; that only changes the
   hidden distance between rows, which the layout records.
6. **Matte (anti-glare) surface.**
7. **60 Hz is enough.** A faster monitor is fine, set to 60 Hz.

**Recommended: Dell P2425H.** 23.8 inches, IPS, 1920 × 1080 at up to 100 Hz, HDMI, DisplayPort
and VGA inputs, anti-glare surface. It is in Dell's business line and widely stocked, so four
matching units are easy to buy at once. Its VESA pattern and bezel widths were not in the sources
read; check them in Dell's datasheet.

Avoid:

- **OLED.** Several scenes keep parts of the picture still for hours (horizons, tree lines,
  scenery), which risks burn-in. Few 24-inch 1080p OLEDs exist anyway.
- **Monitors with only HDMI and VGA**, common at the budget end. Two of them would need active
  USB-C-to-HDMI adapters on the USB4 ports. That works, but adds a part that can fail.

**Running hours.** Office monitors are designed for a working day. If the wall will run all day,
every day, either switch it off overnight on a schedule or use commercial (signage) displays with
a stated duty rating. 24-inch signage models exist (the Samsung QB24C is rated 16 hours a day,
7 days a week), cost more, and fewer have DisplayPort inputs.

## Cables

| PC output | Cable | Monitor input |
| --- | --- | --- |
| HDMI | HDMI | HDMI |
| DisplayPort | DisplayPort | DisplayPort |
| USB4, first port | USB-C to DisplayPort (passive, DP alt mode) | DisplayPort |
| USB4, second port | USB-C to DisplayPort (passive, DP alt mode) | DisplayPort |

At 1080p and 60 Hz any certified cable has bandwidth to spare, so length matters more. Measure the
runs from where the PC will sit; passive cables are reliable up to 2–3 m.

Do not use:

- **DisplayLink docks or adapters.** They send compressed video over USB, rendered by a CPU
  driver, and stutter on full-screen animation.
- **MST hubs or daisy-chained monitors.** They share one output between screens. Four real
  outputs are simpler.

## Mounting

Layout positions are those of the image (the lit area), in millimeters. For the artwork to line up
across the gaps, only the image positions matter; bezels just hide part of the world. After
mounting, measure from image edge to image edge, horizontally and vertically (bottom edges are
usually thicker), and enter the positions in Layout.

Use one VESA mount per monitor, on the wall or on a rail, so each monitor can be placed on its
own. Most 2 × 2 quad stands fix the monitors in a grid and cannot do the staggered arrangement.

## Settings on the wall

- All four monitors at 1920 × 1080, 60 Hz, 100% scaling.
- Preview resolution **Balanced** (native) or **Auto**. The default, High, renders four times as
  many pixels.
- **Not supported yet: one window across all four screens.** Fullscreen today fits the whole wall
  onto one monitor, and browser fullscreen covers only one screen. The wall needs a mode in which
  one window spans the desktop and each panel fills exactly its own monitor. It should work with
  any number of screens from one to four, so that two screens can be tested before four exist.

## Testing with fewer than four monitors

Testing does not need four real monitors. Each question has a cheaper setup:

| Question | What it takes | How |
| --- | --- | --- |
| Do all four outputs work at once? | One screen and three display emulators | See [Display emulators](#display-emulators). |
| Is the PC fast enough? | One 1080p or 4K screen | Fullscreen, Grid arrangement, High on a 1080p screen or Balanced on a 4K one. Each panel then renders at about 1850 × 1040 (93% of a 1080p screen) on a 3840 × 2160 canvas, close to the wall's load. Keep the emulators plugged in so the PC drives four outputs. Watch the FPS counter, then run `npm run test:soak -- --hours 8`. |
| How does the whole wall look? | A 4K TV of about 50 inches | With the same settings, the Grid arrangement (1084 × 620 mm of image) shows at about real size: a 50-inch screen is about 1107 × 623 mm. Set the TV to its PC or Game mode to turn off overscan and motion smoothing. |
| Does the picture line up across a gap? Do neighboring screens look in step? | Two screens | Sync Study's moving bars and diagonals, crossing the gap. Any second screen shows alignment. For timing, use two of the same model ([timing](timing.md#real-hardware-validation)). Needs the four-screen mode under [Settings](#settings-on-the-wall), working with two screens. |
| Does the arrangement suit the room? | Paper or card | Cut four rectangles at the monitors' outer size and tape them up. |

### Display emulators

HDMI and DisplayPort display emulators ("dummy plugs", sold for headless PCs) cost a few dollars
each. The PC treats each one as a connected monitor and drives it like one. For the USB4 ports,
use a USB-C-to-DisplayPort cable with a DisplayPort emulator, or a USB-C-to-HDMI adapter with an
HDMI emulator. Choose emulators that offer 1920 × 1080 at 60 Hz, and set that mode.

1. Check that the display settings list four screens at once, each at 1920 × 1080 and 60 Hz.
2. Move the real screen to each port in turn and check that it shows a picture there.
3. Once the four-screen mode exists, a screenshot of the whole desktop includes the emulated
   screens and shows what each panel would display.

### Order

1. Buy the PC first, from a seller with easy returns, and run the first two tests within the
   return period.
2. Buy monitors as they are needed: two of the recommended model for the seam and timing tests,
   the other two later. Monitors bought later may come from a different panel batch; match
   brightness and color by eye in the monitors' menus.
3. Check synchronization between screens as described in
   [Real hardware validation](timing.md#real-hardware-validation).

## Open questions

- Operating system. These PCs ship with Windows. The GPU figures in the `780m` estimates come from
  Linux (Mesa). Either should work; neither has been tried.
- Whether the 780M holds 60 frames per second with every artwork on four 1080p screens. It has
  only been estimated (`tools/strata-lab/pi-budget/`), not measured.

## Status

| Claim | Where it comes from | Checked? |
| --- | --- | --- |
| K8 Plus and UM890 Pro drive four displays | Manufacturer listings | Not tested with four screens |
| Beelink SER8 drives three | Notebookcheck review, Beelink's page | Reviewed by a third party |
| Dell P2425H panel, inputs, refresh | Dell and retailer listings | VESA pattern and bezels not confirmed |
| Samsung QB24C duty rating | Retailer listing | Not confirmed with Samsung |
| 780M performance with these artworks | `pi-budget` estimates | Not measured |

## Sources

- GMKtec K8 Plus: [Newegg listing](https://www.newegg.com/gmktec-barebone-systems-mini-pc-amd-ryzen-7-8845hs-k8-plus-0-0/p/2SW-007C-00006),
  [TechRadar review](https://www.techradar.com/computing/gmktec-nucbox-k8-plus-mini-pc-review),
  [Lon.TV review](https://blog.lon.tv/?p=3544)
- Minisforum UM890 Pro: [Minisforum store](https://store.minisforum.com/products/minisforum-um890pro)
- Beelink SER8: [Notebookcheck review](https://www.notebookcheck.net/Beelink-SER8-PC-review-with-an-AMD-Ryzen-7-8845HS.857066.0.html),
  [Beelink](https://www.bee-link.com/products/beelink-ser8-8845hs)
- Ryzen AI 9 HX 370 mini PCs: [Guru3D](https://www.guru3d.com/review/review-amd-ryzen-ai-9-370-and-radeon-880m-in-the-acemagic-f3a-mini-pc/),
  [PCWorld, AI X1 Pro](https://www.pcworld.com/article/2965907/minisforum-ai-x1-pro-review-a-mini-pc-with-maximum-performance.html),
  [PC Gamer, SER9](https://www.pcgamer.com/hardware/gaming-pcs/beelink-ser9-review)
- Dell P2425H: [Dell](https://dell.com/en-hr/shop/dell-monitors/dell-24-monitor-p2425h/spd/p2425h-monitor),
  [DisplaySpecifications](https://www.displayspecifications.com/en/model/e2083943),
  [B&H](https://www.bhphotovideo.com/c/product/1822417-REG/dell_24_p2425h_monitor.html),
  [Dell datasheet](https://www.delltechnologies.com/asset/nl-nl/products/electronics-and-accessories/technical-support/dell-24-monitor-p2425h-datasheet.pdf.external)
- Samsung QB24C: [B&H](https://www.bhphotovideo.com/c/product/1879189-REG/samsung_qb24c_qbc_series_24_full.html)
