# Installation hardware

Hardware for running Vista on a wall, rewritten on 30 December 2026. It replaces the four-monitor
plan of November (in this file's history), whose mini PC (Radeon 780M) is too slow for Vista as it
is now. **This is a proposal: the owner has not chosen yet, and nothing here has been bought or
tried.** Prices are from search results of that day; check them, and the spec sheets, before buying.

## The proposal

Decided by the owner, 30 December: $2,100 is too much for a hobby. **No films drawn beforehand, and not the laptop:** they need it for other things, and it overheats and gets very loud with Vista. So Vista runs live on a computer of its own, as cheap and quiet as can be.

| | What | About |
| --- | --- | --- |
| **Screen (proposed)** | A plain 50-inch 4K TV | $150 to $250 |
| **Computer (proposed)** | A second-hand desktop with a used Radeon RX 6600 put in | $220 to $240 for the card (sold prices); some $180 to $350 for the desktop (asking prices, 10th-generation i5 with 16 GB) |
| Computer, no tinkering | A complete used gaming PC of that class | $600 to $900 |
| Computer, new and quiet | Valve Steam Machine | $1,050 |

**The RX 6600:** Notebookcheck rates it a little above the RTX 3060 Laptop (10.3 to 9.1), so by the timings below perhaps 8 to 13 ms a picture, under half of the 33 there are: room for Vista to grow, and little work for the fans. It draws some 120 W in games; PowerColor's Fighter was measured at 29.7 dBA, others nearer 40, so the cooler matters. Vista has not been tried on an AMD card.
**If the desktop has no graphics plug:** a GeForce RTX 3050 6 GB ($204 used, $210 to $270 new) takes its power from the slot and comes in low versions. It costs the same and is about half as fast: perhaps 16 to 27 ms, so it just does today.

**The desktop:** a standard tower, not a slim one: room for a full-height card, a power supply of 450 W or so with an 8-pin graphics plug (many office PCs have neither), 16 GB of memory, a processor of about 2019 or later (the page's own thread counts too).

## What Vista needs

| | | Known from |
| --- | --- | --- |
| Pace | 30 pictures a second, so 33 ms for each | the owner's decision, 22 December |
| On the owner's laptop (RTX 3060 Laptop), 4K wall, newest version, twelve places | the card 11.6 ms on the mean, 9.2 to 14.9 by place; the page's main thread 6.9 on the mean, some 10 at most, at the same time | measured by the card's own clock, 30 December (the lead). Replaces the 15 to 23 ms of the day before, which added the two together |
| The same card once warm | a third longer for the same work | measured, 30 December: go by sustained speed and cooling |
| On an NVIDIA L4 at 3840 x 2160 | half the pictures under 8.5 ms in a wood | measured, 23 December, before the animals and the newer lands |
| On a Radeon 780M | some 24 to 39 ms: too slow at the worst places, until about a third of the work is taken out (planned, not begun) | estimate: Notebookcheck rates it at about 0.4 of the RTX 3060 Laptop |
| Size of the screen | hardly matters: the scene is drawn 1920 across and the last strokes at 2560 x 1440 at most, whatever the screen | `tools/strata-lab/painted/README.md`, "On a wall" |

So: at least half the real speed of the laptop's card, and clearly more if it is to be quiet. A chip that is busy half of
the time needs little air; one that is always at its limit does not.

## Computer

Small boxes are loud for their small fans, not for running long. A larger case with slow fans is quieter.

| | For | Against |
| --- | --- | --- |
| **Desktop, RTX 5060**, from $1,200 ready-made (the pick if money mattered less) | By published comparisons at least 1.5 times the laptop's chip, so perhaps 6 to 10 ms. The same maker's chips as the two Vista was timed on. Any part can be replaced | How quiet it is depends on the parts; ready-made gaming PCs are not chosen for that |
| **Valve Steam Machine**, 512 GB, $1,049 | A cube with one large fan; reviewers call it near silent under load. Of the RTX 4060's class, so a little above the laptop | Less room for Vista to grow, the graphics cannot be replaced, and Vista has not been tried on SteamOS or an AMD chip |
| **Mac mini, M5 Pro**, from $1,699 | Very quiet by reviews | The dearest; Vista has not been tried on a Mac |
| Mini PCs with Radeon 780M or 890M | Small | Too slow at the worst places today, and no cheaper than a used desktop |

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

1. Buy where it can be returned, or try the machine at the seller's: open the public page and look at the giant forest and the jungle.
2. At home, run **Test speed** there too. It is on the owner's private pages; the public page is built without it.
3. Leave it running for a whole day, and listen.

## What Vista still lacks for a wall

- It has never run for days; memory over time has not been measured.
- It reads the date when it opens, so the new day needs a reload; nothing restores a lost graphics context.
  Until that is built: restart the browser every night.
- The controls at the bottom have to be hidden.

## Sources

Read as search results only; the pages themselves could not be opened from the session.

- Plain 50-inch TVs: [tracked prices, December 2026](https://www.dealblazers.com/blog/best-budget-4k-tvs), [Samsung U8000H](https://www.sammobile.com/news/heres-a-50-inch-2026-samsung-4k-tv-you-can-buy-for-just-250/)
- Hisense CanvasTV: [alternatives to The Frame](https://cast-hub.com/samsung-frame-tv-alternatives/), [50-inch deal](https://theinventory.com/hisense-50-inch-canvastv-art-tv-deal-samsung-frame-alternative)
- Used desktops: [OptiPlex, 10th generation](https://www.ebay.com/shop/dell-optiplex-10th-gen?_nkw=dell+optiplex+10th+gen); RTX 3050 6 GB: [price](https://www.adorama.com/used-msi-nvidia-geforce-rtx-3050-6gb-gddr6-low-profile-oc-graphics-card-with-dual-fan/p/cuxsig3050lp), [speed, laptop version](https://www.notebookcheck.net/GeForce-RTX-3060-Laptop-GPU-vs-GeForce-RTX-3050-6GB-Laptop-GPU_10478_11576.247598.0.html)
- Used cards: [RX 6600](https://www.pcprice.watch/gpu-buying-guide/rx-6600-price-used-and-specs), [recent sales](https://gpusold.com/), [against the RTX 3060 Laptop](https://notebookcheck.com/Radeon-RX-6600-vs-GeForce-RTX-3060-Laptop-GPU-vs-NVIDIA-GeForce-RTX-3080-12-GB_10962_10478_11367.247532.0.html), [noise of the Fighter](https://techpowerup.com/review/powercolor-radeon-rx-6600-fighter/40.html); an RTX 3060 is dearer, some $320 to $400: [prices](https://dev.to/canirunlocal/used-gpu-prices-december-2026-what-12gb-16gb-and-24gb-cards-actually-sell-for-14a)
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
