# Sky dataset attribution

`stars.json` and `constellations.json` are compact derivatives of data published in the
[`d3-celestial`](https://github.com/ofrohn/d3-celestial) project (`data/stars.6.json`,
`data/constellations.lines.json`, `data/constellations.json`, `data/starnames.json`), retrieved
on 2026-12-26.

- **Star catalogue:** derived from the [HYG database v3](https://github.com/astronexus/HYG-Database)
  (CC BY-SA 4.0) as redistributed by d3-celestial. Stars brighter than or equal to magnitude 6.0
  (5,044 entries, including 493 proper names).
- **Constellation stick figures:** 88 IAU constellations, 743 line segments, originally from the
  [Stellarium](https://stellarium.org/) constellation line set as redistributed by d3-celestial
  (GPL-2.0; data used with attribution).
- **Constellation and star names:** Stellarium / d3-celestial name tables.

The files are transformed to a compact JSON shape (`ra`, `dec` in J2000 degrees; `mag`; `bv`
colour index; optional proper `name` and IAU constellation abbreviation). Coordinates were rounded
to 0.001° (≈ 3.6 arcseconds). No star positions are procedurally invented.
