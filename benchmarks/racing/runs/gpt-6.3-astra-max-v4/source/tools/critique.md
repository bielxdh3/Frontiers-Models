## Visual review

The comparisons under compare/ place the game at left. Each reference occupies another 1920 × 1080 panel. These are inspection sheets, excluded from dist/.

| Shot | Observations |
| --- | --- |
| S1 · 01, 02 | The chase camera looks straight down the lane while 01 looks across the rear quarter. The sun track falls to the right of the car and the palms have smaller crowns. The sea is a thin strip beyond a wall, so the beach curve occupies less of the image than in 02. |
| S2 · 11 | The player car presents its nose while the white car in 11 presents its rear and diffuser. The shoulder catches a broad highlight instead of the narrower streak across the reference car. The camera looks slightly down onto the roof and there is more visible space above the tires. |
| S3 · 02, 04 | There is one main foam band and thinner satellite streaks. The line of surf bends less than the bay in 02. The rocks sit farther apart and the sun reflection is broader and warmer than the reflections on the sheltered water in 04. |
| S4 · 02 | The switchback and road fill most of the foreground. The rock wall is more uniform in color than the layered formations in 02. There is less plant cover on the upper cliff, and a narrower beach is visible below. |
| S5 · 05, 06, 07 | The lighthouse is round with red bands where 05 has a square bell tower. The road is wider relative to the frontages than in 06. Repeated shutters and aligned sills make the blocks more regular, and the plaster has fewer irregular weather stains than 07. |
| S6 · 08, 10 | The hedge at rail height is more continuous. The upper canopy repeats clusters and leaves more sky open in the center. There is a warm transmission glow through the leaves, with less volumetric separation between trunks than in 10. |
| S7 · 14 | The arch and hangers frame the player's lane. The reference shows the span in profile. The supports here are mostly below the sight line, the ravine is smaller and the vegetation at the approach is greener. |
| S8 · 09, 13 | The cars are seen from behind and the left hatch is close to the camera. The pack stretches farther along the road than the group in 13. There is less roadside blur and fewer deep tree shadows than 09. |
| S9 · inspection | Examine the lane-edge wear, segmented curb and rail footings against the close asphalt. The white paint has a cleaner edge than most aged public roads. |
| S10 · comparison to S5 | Low uses the same coordinates and driving approach. Roof and railing edges are softer and the smaller shadow maps give a softer shadow at the lamps. |
| S11 · scale | The parked vehicle uses the sidewalk height. Its roof sits below the door lintel and the tires stay visible down to the paving. |
| S12 · plan | The colored arcs are projected directly from the sampled centerline. The two bridge transitions and the lap line are indicated with checks. |
| S13 · coast at night | Moonlight reflects off the sea. The forward spots light the road around the gantry. Palms become near silhouettes outside the light pools. |
| S14 · village at night | Warm window light contrasts with the cooler beam on the roadway. Adjacent windows sometimes repeat a lighting pattern. The beacon is brighter than the roofline. |
| S15 · cockpit | The driver sits left of center. The rotating wheel and instrument pod remain below the road sight line. The mirror has a reflective housing without a second live rear camera. |

## Known limits

- The supplied commercial screenshots have richer reflected scenery, shadow detail and vegetation variety. This build uses static HDR image-based lighting, approximate coastline reflection, a screen-space edge blur and alpha-cutout plants. The appearance has not been independently rated.
- The driving model uses front tire demand and rear contact integration with bounded lateral slip. Barriers are represented by a continuous spline envelope. The suspension moves visually and the car stays upright. There is no independent airborne or rollover solver.
- The six stationary engine buffers come from one recorded source in six pitch variants, blended with two additional recorded load and coast layers. Ground, skid and ambient sounds reuse filtered samples and simple ambience cues. The UI includes a music level control, but no optional music track.
- The tests exercise keyboard input and simulation. A physical gamepad, an integrated GPU, other browsers and a second clean machine were unavailable for confirmation. Camera clearance and the still sweep cannot establish that every possible user-driven pose is free of clipping.

## Inspection of the 25 m sweeps

Reviewed both 121-frame sheets from the recorded run, one frame at each distance from 0 to 3,000 m. At thumbnail resolution I did not see a detached lane marking, a road-width obstruction, a missing span, clearly stretched vertical cliff UVs or an empty section between village blocks.

- **Waterfront** · The strip between 0 and 275 m shows repeated paving wear and a relatively straight seawall. Glare just beyond the start can reduce contrast. Flags and poles are easier to resolve on High.
- **Cliff** · Rock units and green tufts around 825–950 m repeat visibly. The upper ridge silhouette is simple. Some distant planting is less prominent on Low.
- **Village** · The 1,125–1,750 m sequence has a continuous street edge and openings into deeper rows. A gap at the lighthouse plaza lets the hill show through. Some frontage designs recur within the same block.
- **Woods** · The bridge opens the view around 2,050–2,125 m. The trees framing 2,400–2,750 m have similar heights and silhouettes. The change back to palms and sun glare around 2,875–2,925 m is especially apparent in the sequence.

The stills do not resolve transitions between sample positions. Low culls background plant batches at a shorter distance than High, so changes at the visibility boundary remain possible. The fully timed video covers High in Golden hour. The 6-lap Night test is accelerated.

