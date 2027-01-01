# Electrical engineering, from first battery to power grid

An interactive course that runs in the browser: 32 lessons, each with a live simulation, a worked example and practice questions that never run out, plus a circuit lab with seven design projects that measure what you built.

## Use it

Open `index.html` in a browser. There is nothing to install or build. An internet connection is needed only for the fonts and the maths typesetting.

Progress is saved in that browser only. Clearing its site data clears the progress.

## What it covers

1. Charge and circuits: current, Ohm's law, series and parallel, Kirchhoff, Thévenin
2. Circuits with memory: capacitors, inductors, RLC
3. Alternating current: phasors, AC power, filters
4. Semiconductors and amplifiers: diodes, bipolar transistors, MOSFETs, op-amps, oscillators
5. Digital electronics: logic, flip-flops, sampling
6. Signals, control and communication: Fourier, Laplace, PID, modulation
7. Fields and machines: fields, induction, transformers, three-phase, motors, transmission lines
8. Power and professional practice: converters, the grid, design

It covers the ideas of an undergraduate degree, not all of its depth, and it does not replace bench work. Stay on batteries until you have had hands-on safety training.

## How it works

| File | Job |
| --- | --- |
| `js/solver.js` | Circuit solver: modified nodal analysis, Newton iteration, second-order time steps |
| `js/circuit.js` | Turns a drawn circuit, stored as text, into nodes for the solver |
| `js/view.js` | Draws circuits, wire voltages and moving current |
| `js/ui.js` | Charts, oscilloscope, sliders and readouts |
| `js/lessons/` | The lessons: text, simulation, formulas and question generators |
| `js/projects.js`, `js/lab.js` | Design projects with their checks, and the circuit editor |
| `js/app.js` | Pages, navigation, practice and progress |

## Tests

With Node 20 or later:

```
npm test
```

They check the solver against hand-calculated circuits, every question generator, and that each design project fails as given and passes with its sample solution.
