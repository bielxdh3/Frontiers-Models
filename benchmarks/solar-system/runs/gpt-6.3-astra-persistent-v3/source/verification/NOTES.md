# Orbitarium V3 · verification

[Browse captures](index.html) · [Free throw](free-throw.webm) · [Toolbox](toolbox.webm) · [Controls](../README.md)

## Test conditions

Windows, installed Chrome 150.0.7871.127 in a visible window, NVIDIA GeForce RTX 3070 Ti (Ampere). WebGPU returned a hardware adapter with `isFallbackAdapter` false. Chrome reported that Windows ignores the high-performance preference. I did not measure an RTX 3060 or another browser.

| Normal view at 1920 × 1080 | Samples | Mean fps | 95th percentile | Longest interval | Simulated particles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Observation overview | 360 in 5.985 s | 59.98 | 18.09 ms | 18.53 ms | 0 pressure particles |
| Fast head-on | 457 in 7.600 s | 60.00 | 18.19 ms | 19.39 ms | 8,072 |

[Frame times](frame-times.json) come from Chrome DevTools `FireAnimationFrame` events, coalescing callbacks within 2 ms. They measure browser frame scheduling. Display scanout and sustained speed on other hardware remain unmeasured. I pressed **P** after the normal-view measurement to check the count. Earth contributed 7,011 particles and Mars 1,061.

## What happened

- [Slow, grazing and fast impacts](trajectories.json) at 12,500 simulated seconds produced one hot remnant, a departing smaller core with about 66% of the original projectile mass, and a shattered system respectively. In the fast hit 48.13% of the combined mass was farther than 1.7 primary radii from the original barycentre and above the point-mass escape speed there. That is an instantaneous estimate. Some ejecta can still return.
- In Birth of the Moon, [returning debris](return-stream.png) spread into [an uneven disc](13-debris-disc.png). At 7,900, 13,000 and 26,200 s, 4.42%, 3.09% and 2.25% of mass passed a simple orbital test outside 1.4 primary radii, with negative two-body energy and enough angular momentum to circularize outside the primary. A lasting moon was not demonstrated.
- [The parabolic preset](parabolic-stream.png) produced a long stream near a one-solar-mass black hole. For [the spiral in 17](17-black-hole.png) I cleared the sandbox, placed a roughly 62 Earth-mass hole and placed Earth nearby with **In orbit** selected. The second setup gives the stream time to wrap.
- In the [isolated Earth test](equilibrium.json), the outermost parcel radius changed by 0.91% over 4,000 s. After [three successive lunar strikes](repeat-impact.json) the core settled with 8,141 parcels. Total tracked mass was 99.999986% of the input mass. Numerical drift remains, including 0.036 km/s of centre-of-mass motion in the grazing test.

## Comparisons and limits

The contact view keeps the far side mapped and heats the seam first. The splash is chunkier and the streams are thinner than in the inspiration images. Individual clumps and the laser trench reveal the particle spacing. Surface sharpness can shift at reconstruction. The opening has a broader dawn band than the orbital photograph. Solar arcs and the Io and Enceladus plumes are more regular, Jupiter has smoother small eddies, and Saturn has a steeper apparent tilt and coarser nearby ice.

The solver uses settled two-layer profiles, softened gravity, a pressure kernel capped at 96 neighbours, simplified material laws and approximate thermal losses. Surface volumes are 64³ or 96³. Settled groups retain their parcels and rotate rigidly. Distant spray uses ballistic grains with reaction on massive bodies and no grain-to-grain pressure or self-gravity. Energy and angular momentum are approximate. Star layers, the supernova front and light bending are visual models. The [front test](shell.json) checks heat and velocity delivered to grains. Satellite phases and some axes are illustrative.

Very long throws can require a speed adjustment or miss. Very dense scenes can hide labels, slow simulated time and shorten the roughly ten-second, 192 MiB replay. Tiny pieces may be selected in groups. The [20-tool checks](targets-fragments.json) on loose grains and on the [Moon](targets-moon.json), [Earth](targets-earth.json) and [Jupiter](targets-jupiter.json) check interaction and errors. They do not establish physical accuracy for every combination.

## Capture method

The 26 numbered PNGs and two real-time WebM recordings use the visitor interface and ordinary settings. Playwright sent mouse and keyboard input. The contact, particle and X-ray views share a paused state. Some stills were taken during development before later camera, surface and control refinements. The final production bundle was recorded in real time at 25 fps. Free throw lasts 28.20 s and Toolbox lasts 141.48 s. The particle meter briefly showed 48 fps during Supernova with 23,800 particles. [Node tests](tests.txt), [offline checks](offline.txt) and the numerical diagnostics are separate from capture. Device loss was induced in a separate Chrome session and the restored solver still displayed 7,011 particles. No physical GPU disconnect was tested.
