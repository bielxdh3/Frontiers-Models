# Orbitarium

A desktop WebGPU Solar System observatory and physics sandbox. Observation is a living system you can travel through. The sandbox is the same system, free to break.

## Run

```bash
npm install
npm run dev
```

Open the local address Vite prints. The app needs a desktop browser with WebGPU, such as Chrome or Edge.

Static build:

```bash
npm run build
npm run preview
```

`dist/` is a static site with relative paths. Serve that folder from any static server. It does not need the network after the files are loaded.

## Controls

Observation and sandbox share the camera:

- Drag to orbit. In observation, left-drag orbits. In the sandbox, the right button always orbits.
- Wheel zooms.
- In observation, click a world to fly there. In the sandbox, a click selects and a double-click flies. The camera then travels with the world.
- `W` `A` `S` `D` `Q` `E` free flight.
- `Esc` returns to the Hand in the sandbox, and skips the opening.
- `Space` pauses.
- `P` shows only the simulated particles, coloured by the body they came from, with the particle count and frame rate.

Sandbox:

- The Hand picks a body with a click. Drag to carry it. Release while still and it stays with its surroundings. Release while moving and it is thrown.
- The other nineteen tools sit on the hotbar. Each one shows a short hint.
- Replay, pause, speed and Scenarios sit above the hotbar.
- Clear all, Restart and Leave are in the upper corner.

The interface follows the browser language: Portuguese when the locale starts with `pt`, otherwise English.

## What is simulated

Whole planets move under mutual gravity. When tides or a tool make a body matter as particles, a WebGPU smoothed-particle solver takes over. Collisions, cuts and thrown worlds come from that solver, not from a canned animation.
