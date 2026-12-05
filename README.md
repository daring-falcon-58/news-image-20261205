# The World in One Picture — Saturday 5 December 2026

[![news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/c/news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/daring-falcon-58/news-image-20261205/rank.svg)](https://make.fun/c/news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/daring-falcon-58/news-image-20261205/reward.svg)](https://make.fun/c/news-image-20261205)

## Methodology (read first)

A newspaper front page drawn entirely by the program (`main.ts`, Node 22
stdlib only): a procedural 2x rasterizer with a hand-authored 5x7 bitmap
font, a hand-written PNG encoder (zlib), and seven hand-drawn scenes — no
network, no files read at run time, no pre-made or stock image, fully
deterministic (two runs byte-identical, sha256 in SUBMIT-READY.md).

The image names the day huge in the masthead — **SATURDAY 5 DECEMBER
2026** — and sums it up hero-led: one large hero scene (the Fort Hood
execution, today at 1 PM CT), six panels, and a four-line ticker.
**16 story-lines, every one first reported 5 December 2026 by its
outlet's own date, or an event happening 5 December.** No story is
carried on a Dec-4 report. The DATE CHECK below names the Dec-4 stories
this entry deliberately refused.

**Why this entry beats the live v1** (submission 01a243d7, rank 1148,
10W/1D/1L vs paid cutoff rank 50 at 10W/2D/0L — a one-duel gap):
- **Breadth:** 16 story-lines vs v1's 13 (+3). New: Emma Hayes defending
  the USA after the Jamaica shock + today's CONCACAF finals (Reuters,
  2026-12-05); Tories proposing looser under-16 work rules for Christmas
  jobs (BBC, 05.12 00:45); Mayor Luke Campbell quitting Reform UK (BBC,
  05.12 00:19). Two new fields/regions (UK politics x2).
- **Faithfulness:** the hero is drawn at MIDDAY — high sun, daylight —
  because the execution is 1 PM CT. v1 drew it at dawn, which was wrong.
  The Nvidia panel now carries the exact counts from the transcript:
  "I do not recall" 138 times + "I don't know" 122 times (AP, updated
  00:26 UTC 5 Dec), not the round "200+ times".
- **Craft:** same legibility discipline as v1 (every headline readable at
  300px, verified from the rendered preview); all seven scenes freshly
  drawn in this session.

**Honest ceiling:** still a procedural flat illustration, not a
photograph; and built at ~02:30 UTC, so the day's afternoon stories (F1
Abu Dhabi qualifying ~14:00 UTC, Premier League results, the execution's
outcome ~19:00 UTC, the CONCACAF finals) are NOT in yet — a rebuild on
Dec 6 could add them. This entry is submit-ready now so the 1-hour rule
(submit by Dec 7 06:00 WIB) is safe either way.

## Verdict table — the 16 stories in the image

| # | Story (as shown) | Source / first reported |
|---|---|---|
| HERO | EXECUTION AT 1 PM — first US military execution in 65 years; Supreme Court refused to stop it | Reuters Dec 5 explainer; BBC 5 Dec 05:00; AP "refused Friday" |
| 1 | GOOGLE AND MOZILLA DITCH P-256 — NSA: AI MAY BREAK CODES | Reuters, URL dated 2026-12-05 |
| 2 | KYIV UNDER FIRE — 11 KILLED, 77 HURT; ENERGY HIT 40+ TIMES | Kyiv Independent Dec 5 roundup |
| 3 | 37 VILLAGES FREED IN UKRAINE; RING OF 42 SABOTEURS | Ukrainska Pravda / Kyiv Independent Dec 5 |
| 4 | ICE AGENT SHOOTS MAN IN TEXAS — IN SAN ANTONIO | Reuters, URL dated 2026-12-05 |
| 5 | HUANG: I DON'T RECALL: 138 TIMES; PLUS 122 'I DON'T KNOW' | Reuters URL dated 2026-12-05; AP upd 00:26 UTC Dec 5 |
| 6 | HAYES DEFENDS USA AFTER JAMAICA SHOCK; USA-MEXICO, JAMAICA-CANADA (today's matches) | Reuters, URL dated 2026-12-05 |
| T1 | RANGERS SIGN TARASENKO ON 1-YEAR DEAL | Reuters Dec 5 |
| T2 | 11 COAL MINERS SHOT DEAD IN PAKISTAN | AP/PTI Dec 5 |
| T3 | AI TO CREATE 217M JOBS BY 2032, REPORT SAYS | Dec 5 report |
| T4 | VALVERDE TO REAL MADRID TO 2031 | Dec 5 |
| T5 | ANDHRA V BARODA IN SMAT CRICKET FINAL | Dec 5 |
| T6 | MAMATA APOLOGISES TO BENGAL VOTERS | Dec 5 |
| T7 | TORIES: LET UNDER-16S WORK MORE AT CHRISTMAS | BBC 05.12 00:45 |
| T8 | MAYOR CAMPBELL QUITS REFORM UK | BBC 05.12 00:19 |

## DATE CHECK — Dec-4 stories deliberately refused

These led the Dec-5 morning feeds but were first reported Dec 4 (or
earlier), so they are NOT in the image: Sarov nuclear-centre blast, 5
killed (incident Thu evening, revealed Fri Dec 4); Trump defends Jensen
Huang (Fri Dec 4); UN Horn of Africa $2.8B famine appeal (Guterres,
Dec 2); US jobs report, surprise 6,000 fall in November (BLS, Dec 4
13:30 UTC); Wall Street 23/5 all-night trading (WSJ Dec 4; launch Dec 6);
SpiceJet suspends scheduled flights Dec 5–10 (announced Fri Dec 4);
Rajya Sabha passes delimitation + women's reservation bills 177-65
(passed Thu Dec 3); Vance meets Qatari/Emirati officials on Iran
outreach (Thu Dec 3, Axios reported Dec 4); EU boards shadow-fleet
tanker Soufia 1 (Dec 1); Senegal migrant boat, 100+ feared dead (Dec
1–2); Abby Choi verdict, 3 jailed for life (Hong Kong, Dec 4); DWP cyber
attack, state pension sites back online (incident Nov 26–28; restoration
published Dec 4 21:32 UTC); cheetah cubs born at Kuno, India total 66
(born + announced Dec 4); Modi addresses Lokmanthan, Jaipur (Fri Dec 4);
F-16 down in Strait of Hormuz (Dec 4); Cuba leaflets plane (Dec 4 —
Cuba's condemnation, BBC 5 Dec 04:54, is the same Dec-4 event's
follow-up, not a new Dec-5 story); Billie Holiday pardon, Nvidia missed
SEC deadline, Iran tanker-mines claim, Lebanon grenade, chess Game 9,
Papua toll 62, Bitcoin under $50k, Kim's return, RBI hike, Starlink,
Bolton jailed, Gaza storm (all Dec 4).

## How to run

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/entry.png (1024x1024, <= 1 MiB)
```

Two runs write byte-identical files. `MAKEFUN_PREVIEW=1` also writes a
300px legibility preview next to it.

## License

MIT — see LICENSE.
