# Installation hardware

Hardware for running Vista on a wall, rewritten on 30 December 2026. It replaces the four-monitor
plan of November (in this file's history), whose mini PC (Radeon 780M) is too slow for Vista as it
is now. **This is a proposal: the owner has not chosen yet, and nothing here has been bought or
tried.** Prices are from search results of that day; check them, and the spec sheets, before buying.

## The proposal

The owner, 30 December, on a first proposal of about $2,100: "pretty expensive for a hobby piece of art". So the cheap way comes first.

| | What | About | What one gets |
| --- | --- | --- | --- |
| 0 | The laptop on a TV or monitor that is already there, by HDMI | $0 | Vista live, whenever the laptop is there |
| **1 (proposed)** | **A plain 50-inch 4K TV that plays films of Vista** from a USB stick; the laptop makes the films | **$150 to $250**, and some $15 for the stick | A silent wall that runs for as long as one likes. Live too, whenever the laptop is plugged in |
| 2 | The same with a matte art TV | $750 to $900 for the TV | It looks more like a painting, above all in a bright room |
| 3 | A computer of its own | $1,050 to $1,200 more | Live all day, a new world each day |

### Films instead of a computer

- **For:** no fan, nothing that can crash, no new day or lost graphics context to look after. A film is drawn picture by picture, so it never stutters, and it can be drawn finer than the live page.
- **Against:** it repeats. It is a new world only when a new film is made, and one cannot steer it.
- **Size:** at the 16 Mbit/s our films have at 1920 x 1080, an hour is about 7 GB and a whole day's walk of nine hours about 65 GB.
- **Time:** not measured for the walk. A 20 s film of a stage scene took the laptop 38 s in all, so perhaps two hours for an hour of film; overnight, then.
- **To be done:** the render desk hands films over in pieces of 28 MB through claude.ai, which has room for 1 GB in all. An hour has to be written straight to the laptop's disk. For a first try, a screen recorder on the laptop does.
- **Check on the TV:** that its USB player repeats a film without a gap or a bar over the picture. A streaming stick is the way out if not.

The rest of this page is about way 3, and the better screens.

## What Vista needs

| | | Known from |
| --- | --- | --- |
| Pace | 30 pictures a second, so 33 ms for each | the owner's decision, 22 December |
| On the owner's laptop (RTX 3060 Laptop) | 15 to 23 ms at about 2258 x 1153; in one test the same place took 27 to 39 ms within seconds, as the chip changed its speed | measured, 29 December |
| On an NVIDIA L4 at 3840 x 2160 | half the pictures under 8.5 ms in a wood | measured, 23 December, before the animals and the newer lands |
| On a Radeon 780M | some 40 to 60 ms: too slow | estimate: Notebookcheck rates it at about 0.4 of the RTX 3060 Laptop |
| Size of the screen | hardly matters: the scene is drawn 1920 across and the last strokes at 2560 x 1440 at most, whatever the screen | `tools/strata-lab/painted/README.md`, "On a wall" |

So: at least the laptop's class, and clearly more if it is to be quiet. A chip that is busy half of
the time needs little air; one that is always at its limit does not.

## Computer

Small boxes are loud for their small fans, not for running long. A larger case with slow fans is quieter.

| | For | Against |
| --- | --- | --- |
| **Desktop, RTX 5060**, from $1,200 ready-made (the pick for way 3) | By published comparisons at least 1.5 times the laptop's chip, so perhaps 10 to 17 ms. The same maker's chips as the two Vista was timed on. Any part can be replaced | How quiet it is depends on the parts; ready-made gaming PCs are not chosen for that |
| **Valve Steam Machine**, 512 GB, $1,049 | A cube with one large fan; reviewers call it near silent under load. Of the RTX 4060's class, so a little above the laptop | Less room for Vista to grow, the graphics cannot be replaced, and Vista has not been tried on SteamOS or an AMD chip |
| **Mac mini, M5 Pro**, from $1,699 | Very quiet by reviews | The dearest; Vista has not been tried on a Mac |
| Mini PCs with Radeon 780M or 890M | Small, cheap | Too slow |

For the desktop: a card whose fans stop when it is cool (the MSI RTX 5060 Gaming OC does, and was
measured at 29 dBA in games on an open bench), a case with 120 or 140 mm fans, a tower cooler, 16 GB of
memory or more.

**The surest silence is distance.** The PC can stand in a closet or the next room; an optical
HDMI cable carries 4K over 10 m and more. It needs air there, so not a closed cupboard.

## Screen

48 inches means OLED; matte 4K LCDs come in 50. A 50-inch picture is about 1107 x 623 mm, a 48-inch one
1063 x 598. As Vista's work does not grow with the screen, 55 or 65 inches cost the PC nothing.

| | For | Against |
| --- | --- | --- |
| **Plain 50-inch 4K TV**, $150 to $250 (proposed) | A fifth of the price | Shinier, so hang it away from windows; a plain black edge, which a wooden frame can hide |
| **Samsung The Frame, 50 inch**, $860 to $900 (Hisense's CanvasTV, $750 to $800, is much the same idea) | Matte, hangs flat, framed like a picture; no burn-in | Blacks are weaker in a dark room; blue out of the box (RTINGS), so set the color. Not made for 24 hours a day |
| **Samsung QM50C** (signage), $890 to $1,150 | Listed for 24/7, 500 nits, non-glare | Looks like an office screen |
| **LG C6 OLED, 48 inch**, $870 to $1,200 | The best blacks: caves, storms, dusk | Burn-in: Vista's horizon and its three travelers stay in much the same place for hours. RTINGS also notes visible stutter at low frame rates, and Vista runs at 30 |

Any of them: 60 Hz (30 divides it evenly), PC or Game mode, motion smoothing off.

## More than one screen

- **A label (about $255).** A color e-paper sheet beside the picture, like a museum's:
  the day's map, the country's name, what has been met. It makes no light or noise, costs the graphics
  card nothing, and takes 12 to 19 s to change, which suits a new country every 45 minutes or so.
- **Souvenirs.** Several small e-paper frames of different sizes. During the day each takes one still
  from the walk; at dusk they hang there as the day's journey.
- **A second live view** (an animal through a long lens, on a small screen). The best show, but Vista
  has one camera, and another view costs nearly another whole picture on the card.
- **One view across several screens** works today at any shape, but all of them share a scene 1920 across, so
  it is soft unless that is raised.

## Before buying a computer

1. Connect the laptop to any 4K TV by HDMI and open Vista full screen, on the RTX 3060 and not the
   built-in Intel chip.
2. Run **Test speed** in the giant forest and in the jungle. It is on the owner's private pages; the
   public page is built without it.
3. Leave it running for a whole day.

## What Vista still lacks for a wall

- It has never run for days; memory over time has not been measured.
- It reads the date when it opens, so the new day needs a reload; nothing restores a lost graphics context.
  Until that is built: restart the browser every night.
- The controls at the bottom have to be hidden.

## Sources

Read as search results only; the pages themselves could not be opened from the session.

- Plain 50-inch TVs: [tracked prices, December 2026](https://www.dealblazers.com/blog/best-budget-4k-tvs), [Samsung U8000H](https://www.sammobile.com/news/heres-a-50-inch-2026-samsung-4k-tv-you-can-buy-for-just-250/)
- Hisense CanvasTV: [alternatives to The Frame](https://cast-hub.com/samsung-frame-tv-alternatives/), [50-inch deal](https://theinventory.com/hisense-50-inch-canvastv-art-tv-deal-samsung-frame-alternative)
- Used RTX 3060 cards, about $320 to $400 for the card alone, so building from used parts saves little: [prices](https://dev.to/canirunlocal/used-gpu-prices-december-2026-what-12gb-16gb-and-24gb-cards-actually-sell-for-14a)
- RTX 5060: [Notebookcheck, against the RTX 4060](https://www.notebookcheck.net/NVIDIA-GeForce-RTX-4060-vs-NVIDIA-GeForce-RTX-5060_11593_12954.247598.0.html),
  [TechPowerUp, MSI Gaming OC noise](https://www.techpowerup.com/review/msi-geforce-rtx-5060-gaming-oc/38.html),
  [PC Guide, ready-made PC](https://www.pcguide.com/deals/rtx-5060-prebuilt-pc-dips-under-1200-with-newegg-after-christmas-deal/)
- RTX 3060 Laptop: [against the 780M](https://notebookcheck.com/NVIDIA-GeForce-RTX-3060-vs-Radeon-780M-vs-GeForce-RTX-3060-Laptop-GPU_10960_11564_10478.247532.0.html),
  [against the RTX 4060 Laptop](https://www.notebookcheck.net/Impressive-RTX-4060-laptop-GPU-performs-on-par-with-RTX-3070-Ti-laptop-and-beats-RTX-3060-mobile-by-27-in-preliminary-review.693503.0.html)
- Steam Machine: [Club386](https://www.club386.com/steam-machine-review/), [PC Gamer](https://www.pcgamer.com/hardware/gaming-pcs/steam-machine-review-2026/),
  [graphics class](https://www.steamfps.com/guides/steam-machine-gpu-equivalent), [on sale](https://shattered.io/steam-machine-512gb-direct-purchase-2tb-waitlist-closed-1049/)
- Mac mini M5 Pro: [price](https://adamtalks.tech/reviews/m5-pro-mac-mini-review/), [Fstoppers](https://fstoppers.com/gear/mac-mini-m5-pro-review-fast-silent-desktop-photo-and-video-work-904700)
- The Frame: [RTINGS, 2026](https://www.rtings.com/tv/reviews/samsung/the-frame-2026), [RTINGS, 2024 with the 50-inch](https://www.rtings.com/tv/reviews/samsung/the-frame-2024-qled),
  [50-inch price](https://www.compsource.com/buy/QN50LS03FAFXZA/Samsung-389/The-Frame-QN50LS03FAF-Smart-LEDLCD-TV/)
- QM50C: [24/7 listing](https://icecat.co.uk/amp/p/vendorName/mpn/desc-112609533.html), [price](https://www.crowntv-us.com/blog/samsung-qm50c/)
- LG C6: [RTINGS](https://www.rtings.com/tv/reviews/lg/c6-oled-2026), [price](https://www.xda-developers.com/lg-48-inch-oled-evo-c6-tv-is-730-off/)
- E-paper: [Waveshare 13.3-inch, with Wi-Fi](https://www.waveshare.com/esp32-s3-epaper-13.3e6.htm), [Seeed's kit](https://www.hackster.io/news/seeed-studio-s-epaper-kits-go-big-with-a-13-3-e-ink-spectra-6-six-color-panel-f75f81290c29)
