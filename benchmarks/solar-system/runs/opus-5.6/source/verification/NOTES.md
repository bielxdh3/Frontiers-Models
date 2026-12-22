# Notes

## Tested with

NVIDIA GeForce RTX 3070 Ti (8 GB, driver 621.01, `nvidia / ampere` in WebGPU), Ryzen 7 5700G, Windows 11 Pro, Chrome 150.0.7871.127,
display at 1920×1080 and 60 Hz. Other programs were running on the same card and took 5 to 15 % of it. Nothing else was tested: no AMD or Intel card, no Edge, no
laptop. An RTX 3060 has roughly two thirds of this card's speed; matter then becomes coarser or the clock slower, by design, but I could not measure it.

## Frame rate

Built app, 1920×1080, counted from outside with `requestAnimationFrame`. 60 is the limit of the display.

| | Frames/s | Longest frame | Over 20 ms | Simulated particles |
| --- | --- | --- | --- | --- |
| Opening, overview | 60.0 | 18.7 ms | 0 of 1,141 | none |
| Flight to Saturn and arrival | 60.0 | 18.9 ms | 0 of 540 | none |
| **Fast head-on**, first time | 60.0 | 18.9 ms | 0 of 960 | 61,440 |
| Fast head-on, second time | 60.0 | 18.8 ms | 0 of 961 | 61,440 |
| Birth of the Moon, 25 s | 60.0 | 18.8 ms | 0 of 1,501 | 61,440 |
| The intruder in Saturn's rings | 60.0 | 18.6 ms | 0 of 721 | 159,744, of which 147,456 ring grains |
| Asteroid storm; Earth meets Jupiter | 60.0 | 18.7 ms | 0 of 1,801 | 49,152; 55,296 |

22 bodies thrown at one planet, one every nine seconds: 32 to 60 frames/s, mostly 50 to 60, with up to 130,000 particles, and a clock of 10 to 50 seconds per
second. Loading takes 8 to 12 seconds from a local server. Memory stays level over many scenes; the replay keeps at most about 200 MB.

## What the collisions give

Out of 6.61×10²⁴ kg, measured in the finished app:

- **Slow encounter:** one hot world with 99.7 %. As expected.
- **Grazing blow:** the smaller body goes on, stretched and spinning, with 80 % of its mass at 17 km/s; 1 % escapes as debris. As expected.
- **Fast head-on:** 60 % leaves for good. The brief expects "around half", so this is on the violent side. I left it: the same constants serve everything else.
- **Birth of the Moon:** about 3 % stays in orbit, two to three lunar masses. One or two young moons usually gather from it within a minute or two; often one dips
  too low on its next pass and is drawn into a string of beads. Every run differs.
- **Planet and black hole:** Earth is torn into a ribbon, which curls and breaks into beads. In 20 simulated hours nothing is swallowed: on a parabola at 265,000 km the bound half
  needs far longer to come back. For matter that winds into the hole, use the Black hole tool near a planet. **Picture 17 shows that tool**, not the scenario.

## Beside the references

- **`inspiration/01`, contact** (my 12): the egg shape, the molten line and the untouched far side are there. The reference throws finer, longer rays; my curtain is thicker and its drops are larger.
- **`inspiration/02`, spiral** (my 17): mine is a smooth band seen through bent light, with the far side of the disc above and below the hole as in `open/32`. The reference's wide arms of separate grains, and its close view of them, are missing.
- **`inspiration/03`, stream** (my 13): streams follow orbits and cool to dark. Mine break up into beads sooner and are thinner: 3 % of 61,440 particles is not much matter for a disc.
- **`inspiration/04`, molten planet:** uneven splash and mixed debris are there; the crown has fewer and blunter spikes.
- **`inspiration/05`, inside** (my 24): core and mantle deform, shown with their real temperatures instead of flat colours.
- **`inspiration/06`, laser** (my 18): a glowing trench with debris thrown out. The reference cuts deeper and shows darker, crusted walls.
- **`open/01`, `02`, Sun** (my 03): edge darkening and thin arcs are right. The threads are longer and softer than real granules, and active regions are few.
- **`open/09`, city lights** (my 04): clusters instead of the finest webs. The map has 3 km per pixel.
- **`open/12`, `13`, Jupiter** (my 05): light and terminator match. The zones are whiter, and the finest swirls are procedural.
- **`open/15`, Io** (my 08): two umbrella plumes in natural brightness, much fainter than the enhanced photograph.
- **`open/19`, Saturn** (my 06): bands, gaps and shadows match. The north lacks the greenish cast.
- **`open/21`, ring ice** (my 07): separate angular pieces that do not clump.
- **`open/23`, Enceladus** (my 26): the jets are straighter and more regular than the real curtains.

## Simplifications

**Physics.** Interiors are settled in advance. Calm bodies hold their shape: the small leftover imbalance is measured when they become particles, and subtracted while their material is intact.
Small worlds are computed softer than they are, and calm interiors are kept below melting. Giants are n = 1 polytropes. Exposed melt cools faster than in nature. Deep interiors are joined into fewer particles
when matter calms or the card falls behind. Loose debris that touches nothing only follows gravity, and fades after about four minutes. A star near a black hole is
braked into a circle while it is drained. Antimatter releases far less than mc². Stars are not made of particles, only the gas torn from them is.

**Drawn, not simulated.** The supernova's shell (what it does to planets is simulated). Black holes, which capture at about 3,200 km for one solar mass, and their disc, fed by what
they swallow. Flash and glowing mark of very small rocks. 8 to 24 grains per loose particle; P hides them. Ring grains nobody disturbs follow the orbit formula; P counts them, because they are in the
solver's table.

**Maps.** Far south of Pluto and Charon, north of Triton, and polar gaps of Europa, Ganymede and Callisto are filled in. Several moons are coloured from grey mosaics. See `ASSET-LICENSES.md`.

## What does not work well

- Something small inside a giant sets a slow clock: Earth meets Jupiter plays at 1 to 3 minutes per second and takes a while.
- Matter has a grain. An Earth is 49,152 particles, so the smallest simulated drop is about 300 km wide, and thin sheets tear into pieces of that size.
- At most eight separate groups of matter and four rings are simulated at once. A ninth group joins the nearest; the oldest ring makes room.
- After a violent hit the melt covers the old map completely. Scars and mixed matter stay, but as glowing and then dark rock without new geography.

## Pictures and films

All from the finished build at a visitor's settings, taken with `tools/verify.mjs` and `tools/film.mjs`: real mouse and key events on what is visible, nothing else. For 07, 08, 11 to 18 and 23 to 25 I took
series and picked the moment. 12 and 14 are the same paused instant. The films were recorded in real time by the browser itself, then compressed; no frame was added, moved or retimed, only the first second was cut. A tab
recording never contains the pointer, so the recorder draws one, with a ring while a button is down. It is not part of the app.
