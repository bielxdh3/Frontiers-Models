# Asset licences

Orbitarium ships local copies of the maps and the interface font. Nothing in the running app is loaded from the network.

## Code

| Item | Licence |
| --- | --- |
| Three.js | MIT |
| Vite, TypeScript, Playwright | MIT / Apache-2.0, development only |

## Fonts

| File | Notes |
| --- | --- |
| `public/fonts/Outfit.ttf` | Outfit, SIL Open Font License |
| `public/fonts/InstrumentSans.ttf` | Instrument Sans, SIL Open Font License |

## Maps

The planet, moon, ring and sky maps in `public/textures/` are local derivatives used only as surface colour, night lights, clouds and rings. They are based on publicly released NASA imagery and on the openly licensed sky and Sun photographs listed below. NASA images are generally not subject to copyright in the United States; credit NASA. Where a file is a processed crop or colour conversion, the underlying source remains the credited photograph.

| Use | Credit |
| --- | --- |
| Sun visible-light surface | Matúš Motlo, CC BY-SA 4.0, [The Sun in white light](https://commons.wikimedia.org/wiki/File:The_Sun_in_white_light.jpg) |
| Mercury, Venus, Earth, Moon, Mars | NASA |
| Jupiter, Io, Europa, Ganymede, Callisto | NASA |
| Saturn and rings, Titan, Enceladus | NASA |
| Uranus, Neptune, Triton | NASA |
| Pluto, Charon, Vesta | NASA |
| Milky Way sky | ESO / S. Brunier, CC BY 4.0, [ESO Milky Way](https://commons.wikimedia.org/wiki/File:ESO_-_Milky_Way.jpg) |
| Star field | Derived from the local sky maps shipped with the project |

Reference photographs used only as visual targets during development are not included in the build.
