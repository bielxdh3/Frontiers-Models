# Orbitarium verification

## Browser and hardware

The localhost adapter check before implementation returned NVIDIA Ampere, non-fallback. Chrome 150.0.7871.127 ran headed on Windows with a GeForce RTX 3070 Ti, 8 GB, driver 621.01. Chrome warned that Windows ignores the high-performance preference.

| 1920 × 1080 sample | Browser callbacks/s | 95th percentile interval | Solver particles |
| --- | ---: | ---: | ---: |
| Overview, 2.51 s | 60.07 | 17.8 ms | 0 deformable samples |
| Fast head-on, 1.74 s | 60.33 | 17.6 ms | 10,790 |

The in-app counter also read 60 fps at the fast hit. Forced high-speed playback of dense matter fell to 33 fps in one run. These short samples do not establish sustained GPU throughput or RTX 3060 performance.

The [gallery](index.html) contains 26 numbered screenshots, seven additional shots and two real-time 1920 × 1080 recordings. The sandbox shots and both recordings used visible mouse and keyboard controls. The hand throw runs 30.48 seconds and the toolbox runs 155.44 seconds. Both are 25 fps VP9. In the toolbox, P is visible around 48, 54, 65, 73, 80, 128 and 145 seconds. The last recording shows the separated surfaces after the stretched-triangle correction. Shots 12, 14 and 24 share a paused state. [Compare 18 pairs](compare.html) using the original refs folder.

## Outcomes

| Test | Observed outcome |
| --- | --- |
| Slow encounter | One dominant connected body held 99.99% of the mass at 12,400 simulated seconds. |
| Grazing blow | Two separate bound components and a hot trail. The smaller retained about 7.9% of total mass at 6,000 s. |
| Fast head-on | At 32,000 s, estimated escaping mass was 46.9% in the iterative remnant calculation and 37.6% using the full system barycenter. Neither establishes permanent escape. |
| Birth of the Moon | A [curved stream](ejecta.png), [return](return.png) and [later orbiting clump](orbit-close-pass.png). Frame 13 records the actual orbiting pieces. A continuous settled disc was not observed. |
| Black hole | The specified one-solar-mass [parabolic pass](parabolic.png) stretched Earth into a ribbon. A separate bound orbit created with the tools produced the [spiral](17-black-hole.png). |
| Repeated impacts | Two additional Moon launches hit the same system. The [third impact](third-impact.png) read 13,856 particles and 58 fps. |

[Raw measurements](physics.json) use the same WebGPU solver with controlled substeps and live particles throughout. The escape estimates use a spherical gravitational potential, one based on all mass and one iteratively excluding energetic material around the dominant clump. Results are sensitive to the origin and integration time. The initial high-speed projectile itself can have positive energy. The diagnostic omits the interactive conversion to rotating remnants. [Solver plot](solver-check.png) rows show rest, slow, grazing and fast.

Point-body tests reached the four specified speeds within 0.01 km/s and angles within 0.05°. In a one-year integration, all nine satellite distances stayed within 6% of their semimajor axes. Two moving-target tests reached contact from 260 million km. A separate partition test retained mass, linear momentum and angular momentum across two bound pieces and a free grain.

## Browser checks

- All 12 scenarios opened. [Additional tests](interactions.json) exercised 17 tools on the Moon, Jupiter and sliced Earth, 51 interactions with no browser errors. This checks input handling, not every physical outcome.
- With external requests blocked, the Portuguese static build loaded using 49 local requests. With the browser then offline, the tutorial, gravity reset, collision, particle view, restart and leave worked.
- The unavailable-WebGPU message appeared when the API was hidden. Destroying the device during a paused collision prompted a new device request. All 10,790 samples resumed. No system driver reset was performed.

## Limits

The individual screenshots and hand-throw recording were captured during development. The final toolbox recording and offline build check include the later changes to surface tearing and automatic framing. The separate comparison page needs the supplied refs directory, which is excluded from both ZIP archives.

The solver uses damped granular contact, approximate temperature, direct near gravity and a distant tidal expansion. It caps active particle storage at 32,768 slots. Surface kernels and gaps can show during severe impacts. Size extremes and large simultaneous impacts may underresolve contact. Remnants use connected samples, rotation and a binding estimate. New moons are possible but not guaranteed.

The 5,600 belt rocks respond to bodies as test particles. Undisturbed rings use circular motion. Stellar overflow, heating and screen-space lensing are approximations. Some moon maps reconstruct unseen terrain. Mars uses quantized MOLA data with exaggerated slope shading. City lights, plumes and ring grains remain coarser than the photos. Camera compression, crowding and very long throws can still produce framing or aiming errors. Replay interpolates between stored snapshots, with discrete changes when particle membership changes.
