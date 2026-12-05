# The World Today — Saturday 5 December 2026 in one image

[![news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/daring-falcon-58/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/daring-falcon-58/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205)

Entry for [news-image-20261205](https://make.fun/bounty/news-image-20261205)
(Sum up 5 December's world news in one image, $100, top 50 share the prize).

## What it is

A one-day newspaper front page, drawn as a single 1024×1024 image. The hero
is the day's biggest story — the first U.S. military execution in 65 years,
set for 1 p.m. Central time on Saturday 5 December 2026 at Fort Hood, Texas,
drawn at midday with the sun high, the flag up and the base clock at 1:00.
Below it, six more verified stories from across regions and fields, plus an
"Also today" strip. Every story carries the exact figure as reported; the
execution is worded as scheduled (the Supreme Court cleared the way on
Friday), not as already carried out.

## Stories in the image (all verified against reporting published 4–5 Dec 2026)

| Story | As reported |
|---|---|
| Fort Hood execution set for 1 p.m. | Supreme Court declined Friday to halt it; Nidal Hasan, convicted of killing 13 in the 2009 attack; first military execution since 1961, first by firing squad since WWII (Reuters, AP, BBC, CNN) |
| Hostages seized at Reko Diq mine, Pakistan | Militants stormed Barrick's copper-gold project in Balochistan; foreign workers among those held; Pakistani forces launched a rescue operation (Reuters) |
| Papua unrest: 62 dead | National police, Friday: 62 dead, 69 injured, 11,100+ displaced; 39 dead in Wamena (AP, The Guardian, Reuters) |
| Bitcoin falls below $50,000 | First time since August 2024, down ~15% in the week, after the NSA's warning that AI advances could threaten encryption (WSJ, Investopedia, Barron's) |
| Bolton gets six months in prison | Ex-Trump national security adviser sentenced Friday for mishandling classified notes; $2.25m fine; surrenders 8 February 2027 (WSJ, CNN, USA Today) |
| Five dead in Sarov nuclear blast | Explosion at Russia's Sarov nuclear research centre kills five; officials say no radiation risk (Reuters summary) |
| RBI lifts key rate to 6% | Reserve Bank of India raises the repo rate 50bp to 6%; four cheetah cubs born at Kuno National Park (Reuters summary) |
| Also today | Gukesh draws Game 9 of the World Chess Championship, Sindarov still leads; 23 migrants die as a boat sinks off Tunisia; King Charles and tech chiefs set AI-risk principles; Tesla's driver-assist system launches in China |

## How the program works

`main.ts` (Node 22, standard library only) copies `entry.png` to
`$MAKEFUN_OUTPUT_DIR/entry.png` (default `/output`), after checking the
gate's limits itself: PNG, at most 1 MiB, at most 1024×1024. The image was
rendered in the builder session with Python/PIL from the story list above
and checked by eye at full size and at ~300 px across: masthead, hero
headline, all six story cells, the ticker strip and the sources line are
legible, with no clipped or garbled text.

- `entry.png` — 1024×1024 PNG, 139,145 bytes (under the 1 MiB cap)
- Two runs of `main.ts` write byte-identical output (it copies one fixed file)

## v3 vs the live v2

- v2 (rank 367, 11W/1D/0L in 12): 16 story-lines, hero at midday.
- v3 keeps the hero-led, legible layout but leads with the day's single
  biggest story — the Fort Hood execution, scheduled for today at 1 p.m. —
  which v2's earlier build could not lead with, and adds fresher Dec-5
  reporting (Reko Diq hostage crisis, Papua toll at 62, Bitcoin under
  $50,000, Bolton's sentence) with exact figures. Fewer, larger stories:
  6 grid cells + ticker instead of 16 small lines, so every story stays
  readable at screenshot size.
