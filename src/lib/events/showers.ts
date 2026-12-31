/**
 * Curated annual meteor shower parameters.
 *
 * Radiant positions, peak solar longitudes, ZHRs and parent bodies follow the International Meteor
 * Organization (IMO) Meteor Shower Calendar working list / annual highlights. Peak instants are
 * NOT hard-coded: they are computed each year from the Sun's ecliptic longitude with Astronomy
 * Engine, so the listed peak shifts with the real solar longitude (usually by hours, not days).
 *
 * ZHR = zenithal hourly rate: the ideal rate for a single observer with the radiant at the zenith
 * and a naked-eye limit of +6.5. Real rates are almost always lower.
 */
export type MeteorShower = {
  id: string;
  code: string;
  name: string;
  /** Solar ecliptic longitude of the Sun at the shower's typical maximum (degrees). */
  peakSolarLongitudeDeg: number;
  /** IMO radiant RA/Dec in degrees (J2000). */
  radiantRaDeg: number;
  radiantDecDeg: number;
  radiantConstellation: string;
  /** Approximate peak ZHR (variable for some showers). */
  zhr: number;
  zhrNote?: string;
  parentBody: string;
  /** IMO active period text. */
  activePeriod: string;
  /** Common peak nights (for the subtitle). */
  peakHint: string;
  description: string;
  equipment: string;
};

export const METEOR_SHOWERS: readonly MeteorShower[] = [
  {
    id: "quadrantids",
    code: "QUA",
    name: "Quadrantids",
    peakSolarLongitudeDeg: 283.15,
    radiantRaDeg: 230,
    radiantDecDeg: 49,
    radiantConstellation: "Boötes (the obsolete Quadrans Muralis)",
    zhr: 80,
    zhrNote:
      "Variable; short, sharp peak — rates can reach ~120–200/h in some years, but the maximum lasts only hours.",
    parentBody: "Asteroid (196256) 2003 EH1",
    activePeriod: "Dec 28 – Jan 12",
    peakHint: "around Jan 3–4",
    description:
      "The Quadrantids are a short, sharp shower with a radiant high in the northern sky on early-January nights. The peak lasts only a few hours, so timing matters more than for most showers.",
    equipment:
      "None needed — a dark site, warm clothing and a reclining chair or blanket. Face north-east and look well above the horizon.",
  },
  {
    id: "lyrids",
    code: "LYR",
    name: "Lyrids",
    peakSolarLongitudeDeg: 32.3,
    radiantRaDeg: 271,
    radiantDecDeg: 34,
    radiantConstellation: "Lyra",
    zhr: 18,
    parentBody: "Comet C/1861 G1 (Thatcher)",
    activePeriod: "Apr 14 – Apr 30",
    peakHint: "around Apr 22–23",
    description:
      "One of the oldest recorded meteor showers, the Lyrids produce around 18 meteors per hour under ideal skies, with occasional brighter fireballs. The radiant climbs higher through the second half of the night.",
    equipment:
      "None needed — binoculars are not useful for meteors. Find a dark spot with an open view of the eastern sky and allow 30 minutes to dark-adapt.",
  },
  {
    id: "eta-aquariids",
    code: "ETA",
    name: "Eta Aquariids",
    peakSolarLongitudeDeg: 45.5,
    radiantRaDeg: 338,
    radiantDecDeg: -1,
    radiantConstellation: "Aquarius",
    zhr: 50,
    parentBody: "Comet 1P/Halley",
    activePeriod: "Apr 19 – May 28",
    peakHint: "around May 5–6",
    description:
      "Dust from Halley's Comet produces fast meteors with long trails. The shower favours the Southern Hemisphere and the tropics; in northern mid-latitudes the radiant stays low, so visible rates are lower than the ideal ZHR.",
    equipment: "None needed — look low in the east before dawn from a spot with a clear horizon.",
  },
  {
    id: "southern-delta-aquariids",
    code: "SDA",
    name: "Southern delta Aquariids",
    peakSolarLongitudeDeg: 127,
    radiantRaDeg: 340,
    radiantDecDeg: -16,
    radiantConstellation: "Aquarius",
    zhr: 25,
    parentBody: "Comet 96P/Machholz (likely)",
    activePeriod: "Jul 12 – Aug 23",
    peakHint: "around Jul 29–31",
    description:
      "A broad, gentle shower best seen from the Southern Hemisphere and southern mid-latitudes. Its meteors are faint on average, so dark skies matter more than for brighter showers.",
    equipment:
      "None needed — from a dark site look south around the middle of the night. Binoculars are not useful for meteors.",
  },
  {
    id: "perseids",
    code: "PER",
    name: "Perseids",
    peakSolarLongitudeDeg: 140.0,
    radiantRaDeg: 48,
    radiantDecDeg: 58,
    radiantConstellation: "Perseus",
    zhr: 100,
    parentBody: "Comet 109P/Swift–Tuttle",
    activePeriod: "Jul 17 – Aug 24",
    peakHint: "around Aug 12–13",
    description:
      "The Perseids are the most popular shower of the northern summer, known for bright, fast meteors and frequent trails. Rates rise steadily from late evening as Perseus climbs higher, and the best hours are usually after midnight.",
    equipment:
      "None needed — lie back, look up and keep the radiant (in Perseus) in the corner of your view. Avoid bright phone screens.",
  },
  {
    id: "draconids",
    code: "DRA",
    name: "Draconids",
    peakSolarLongitudeDeg: 197.1,
    radiantRaDeg: 262,
    radiantDecDeg: 54,
    radiantConstellation: "Draco",
    zhr: 10,
    zhrNote: "Variable; usually slow rates, with rare outbursts.",
    parentBody: "Comet 21P/Giacobini–Zinner",
    activePeriod: "Oct 6 – Oct 10",
    peakHint: "around Oct 8–9",
    description:
      "The Draconids are slow-moving meteors radiating from Draco in the northern evening sky. Activity is usually modest, but this shower has produced dramatic outbursts in the past.",
    equipment:
      "None needed — the radiant is high for northern observers in the evening; look up and away from direct light.",
  },
  {
    id: "orionids",
    code: "ORI",
    name: "Orionids",
    peakSolarLongitudeDeg: 208.8,
    radiantRaDeg: 95,
    radiantDecDeg: 16,
    radiantConstellation: "Orion",
    zhr: 20,
    parentBody: "Comet 1P/Halley",
    activePeriod: "Oct 2 – Nov 7",
    peakHint: "around Oct 21–22",
    description:
      "Fast meteors from Halley's Comet radiate from a point near Betelgeuse in Orion. The radiant is well placed after midnight for observers in both hemispheres, and a few bright fireballs are common.",
    equipment: "None needed — face east to south-east after midnight from as dark a site as you can reach.",
  },
  {
    id: "southern-taurids",
    code: "STA",
    name: "Southern Taurids",
    peakSolarLongitudeDeg: 222.5,
    radiantRaDeg: 52,
    radiantDecDeg: 15,
    radiantConstellation: "Taurus / Aries",
    zhr: 5,
    parentBody: "Comet 2P/Encke (Taurid complex)",
    activePeriod: "Sep 15 – Nov 25",
    peakHint: "around Nov 4–5",
    description:
      "The Southern Taurids are a long, low-rate shower known for slow meteors and occasional bright fireballs. They overlap with the Northern Taurids in November.",
    equipment:
      "None needed — look up and be patient; the shower is spread over many nights, so any clear night near the peak is worth checking.",
  },
  {
    id: "northern-taurids",
    code: "NTA",
    name: "Northern Taurids",
    peakSolarLongitudeDeg: 231.5,
    radiantRaDeg: 58,
    radiantDecDeg: 22,
    radiantConstellation: "Taurus / Perseus",
    zhr: 5,
    parentBody: "Comet 2P/Encke (Taurid complex)",
    activePeriod: "Sep 15 – Nov 25",
    peakHint: "around Nov 11–13",
    description:
      "The northern branch of the Taurid complex produces slow, often bright meteors through November. Rates are low, but fireballs make this a rewarding shower for patient observers.",
    equipment: "None needed — dress warmly, look up and give it at least an hour.",
  },
  {
    id: "leonids",
    code: "LEO",
    name: "Leonids",
    peakSolarLongitudeDeg: 235.3,
    radiantRaDeg: 152,
    radiantDecDeg: 22,
    radiantConstellation: "Leo",
    zhr: 15,
    parentBody: "Comet 55P/Tempel–Tuttle",
    activePeriod: "Nov 6 – Nov 30",
    peakHint: "around Nov 17–18",
    description:
      "The Leonids are fast meteors radiating from the Sickle of Leo. The parent comet has produced historic meteor storms roughly every 33 years, but the current annual peak is modest, with the best viewing after midnight.",
    equipment: "None needed — face east after midnight from a dark location.",
  },
  {
    id: "geminids",
    code: "GEM",
    name: "Geminids",
    peakSolarLongitudeDeg: 262.2,
    radiantRaDeg: 112,
    radiantDecDeg: 33,
    radiantConstellation: "Gemini",
    zhr: 150,
    parentBody: "Asteroid (3200) Phaethon",
    activePeriod: "Dec 4 – Dec 20",
    peakHint: "around Dec 13–14",
    description:
      "The Geminids are the strongest annual shower, produced by dust from the asteroid Phaethon rather than a comet. Their radiant is high for most northern observers through the night, and the meteors are often bright and slightly slow.",
    equipment:
      "None needed — this is a great shower for beginners: lie back, stay warm and keep the radiant (near Castor and Pollux) in view.",
  },
  {
    id: "ursids",
    code: "URS",
    name: "Ursids",
    peakSolarLongitudeDeg: 270.7,
    radiantRaDeg: 217,
    radiantDecDeg: 76,
    radiantConstellation: "Ursa Minor",
    zhr: 10,
    parentBody: "Comet 8P/Tuttle",
    activePeriod: "Dec 17 – Dec 26",
    peakHint: "around Dec 22–23",
    description:
      "A quiet shower close to the winter solstice. The radiant lies near the Little Dipper in Ursa Minor and never sets for most northern observers, but cold weather and short nights mean rates are usually low.",
    equipment:
      "None needed — wrap up warmly and face north. From low northern latitudes the radiant stays low, so expect fewer meteors.",
  },
] as const;

export const METEOR_SHOWER_BY_ID: Record<string, MeteorShower> = Object.fromEntries(
  METEOR_SHOWERS.map((shower) => [shower.id, shower]),
);
