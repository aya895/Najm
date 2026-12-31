import type { CatalogObject } from "@/features/catalog/types";

export const galaxyObjects: CatalogObject[] = [
  {
    id: "andromeda-galaxy",
    name: "Andromeda Galaxy (M31)",
    category: "galaxies",
    requiredLevel: 5,
    sortOrder: 11,
    kind: "galaxy",
    tagline: "The nearest large spiral galaxy, visible to the naked eye under dark skies.",
    description:
      "The Andromeda Galaxy is the nearest large spiral galaxy to the Milky Way, about 2.5 million light-years away in the constellation Andromeda. It contains roughly a trillion stars and spans about 220,000 light-years, making it larger than our own galaxy. Its full extent would spread across about six full Moons side by side, though only the bright central region is easily seen with the naked eye from dark skies — the most distant object many people can spot without optical aid.\n\nAndromeda and the Milky Way are falling toward each other under gravity and are expected to merge in several billion years. The galaxy has a family of smaller satellite galaxies, including the bright elliptical companions M32 and M110, and Hubble observations reveal a vast halo around it. Through binoculars, look for a bright core inside a soft oval glow; photographs show spiral arms and dark dust lanes.",
    distanceText: "About 2.5 million light-years from Earth.",
    magnitude: 3.44,
    magnitudeNote:
      "Integrated visual magnitude about 3.44 (some sources give 3.1); its light is spread out, so dark skies are essential to see it with the naked eye.",
    constellation: "Andromeda",
    bestViewing:
      "On autumn evenings in the Northern Hemisphere (October-November), when Andromeda is high overhead. Use a moonless night away from light pollution; from a dark site it is a faint naked-eye smudge.",
    observationTips:
      "Start at the Great Square of Pegasus and follow the two-star chain of Andromeda to the galaxy. Binoculars show an elongated glowing oval; use averted vision and avoid moonlight. Do not expect to see spiral arms visually; they appear in long-exposure photographs.",
    history:
      "The Persian astronomer Abd al-Rahman al-Sufi described a 'little cloud' in Andromeda around 964, an early record of the galaxy. In 1923 Edwin Hubble identified Cepheid variable stars there, showing that Andromeda lies far beyond the Milky Way.",
    image: {
      src: "/images/catalog/andromeda-galaxy.jpg",
      alt: "The Andromeda Galaxy, a tilted spiral with a bright core, glowing dust lanes and two small companion galaxies",
    },
    sources: [
      {
        label: "NASA Science: Messier 31 (Andromeda Galaxy)",
        url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/",
      },
      { label: "NASA Science: Galaxies", url: "https://science.nasa.gov/universe/galaxies/" },
      {
        label: "NASA Science: Hubble Maps Giant Halo Around Andromeda Galaxy",
        url: "https://science.nasa.gov/missions/hubble/hubble-maps-giant-halo-around-andromeda-galaxy/",
      },
      {
        label: "NASA Science: Hubble's Birds-Eye View of Andromeda's Ecosystem",
        url: "https://science.nasa.gov/missions/hubble/nasas-hubble-provides-birds-eye-view-of-andromeda-galaxys-ecosystem/",
      },
    ],
    relatedIds: ["whirlpool-galaxy", "pleiades", "hercules-cluster"],
    sky: { kind: "fixed", raDeg: 10.685, decDeg: 41.269, magnitude: 3.44, renderAs: "deep-sky" },
    quiz: [
      {
        id: "andromeda-galaxy-q1",
        prompt: "What is the Andromeda Galaxy?",
        options: [
          "The nearest large spiral galaxy to the Milky Way",
          "A globular cluster inside the Milky Way",
          "A planetary nebula in the constellation Andromeda",
          "The brightest star in Andromeda",
        ],
        correctIndex: 0,
        explanation:
          "Andromeda is the nearest large spiral galaxy to our own and the most distant object easily seen with the naked eye.",
        difficulty: "easy",
      },
      {
        id: "andromeda-galaxy-q2",
        prompt: "About how far away is the Andromeda Galaxy?",
        options: [
          "About 25,000 light-years",
          "About 250,000 light-years",
          "About 2.5 million light-years",
          "About 2.5 billion light-years",
        ],
        correctIndex: 2,
        explanation: "Andromeda lies about 2.5 million light-years from Earth, far beyond the stars of the Milky Way.",
        difficulty: "easy",
      },
      {
        id: "andromeda-galaxy-q3",
        prompt: "How does the Andromeda Galaxy usually appear to the naked eye from a dark site?",
        options: [
          "A bright point that twinkles",
          "A faint, elongated smudge",
          "A colourful ring",
          "A smooth blue disk",
        ],
        correctIndex: 1,
        explanation:
          "Only the bright central region is easy to see without optical aid, appearing as a small fuzzy oval.",
        difficulty: "easy",
      },
      {
        id: "andromeda-galaxy-q4",
        prompt: "Why is it important to use a dark site and averted vision when observing Andromeda?",
        options: [
          "It is only visible through a solar filter",
          "It moves too quickly to track",
          "It only emits radio waves",
          "Its light is spread over a wide area and has low surface brightness",
        ],
        correctIndex: 3,
        explanation:
          "The galaxy's light is diffuse, so moonlight or city glow easily washes it out; a dark sky makes its broad oval glow visible.",
        difficulty: "medium",
      },
      {
        id: "andromeda-galaxy-q5",
        prompt: "Who described a 'little cloud' in Andromeda around 964?",
        options: ["Tycho Brahe", "Abd al-Rahman al-Sufi", "Galileo Galilei", "Edmond Halley"],
        correctIndex: 1,
        explanation:
          "The Persian astronomer al-Sufi recorded the Andromeda Galaxy as a little cloud in his Book of Fixed Stars.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "whirlpool-galaxy",
    name: "Whirlpool Galaxy (M51)",
    category: "galaxies",
    requiredLevel: 10,
    sortOrder: 21,
    kind: "galaxy",
    tagline: "A classic grand-design spiral caught in a gravitational dance with a small companion.",
    description:
      "The Whirlpool Galaxy is a grand-design spiral galaxy in the constellation Canes Venatici, roughly 23-31 million light-years away depending on the measurement; NASA's APOD lists about 30 million. Its well-defined spiral arms are studded with bright blue young stars and pink star-forming regions, separated by dark lanes of dust. The arms are shaped by the gravity of its smaller yellowish companion, NGC 5195, which appears to tug at the end of one arm.\n\nM51 is one of the most photographed galaxies because its face-on spiral structure is so clear from Earth. It shines at about magnitude 8.4, making it a target for dark skies and a telescope of 6 inches or more. Visually, observers see two faint hazy patches: the bright core of M51 and the smaller companion NGC 5195; photographs reveal the sweeping spiral arms.",
    distanceText:
      "Roughly 23-31 million light-years away. NASA's APOD lists about 30 million light-years, while other estimates place it closer to 23 million.",
    magnitude: 8.4,
    magnitudeNote:
      "Integrated visual magnitude about 8.4; the face-on spiral arms have low surface brightness, so dark skies and a larger amateur telescope are needed to see structure.",
    constellation: "Canes Venatici",
    bestViewing:
      "On spring evenings in the Northern Hemisphere (April-May), when Canes Venatici is high, just below the handle of the Big Dipper. A moonless night away from light pollution makes a major difference.",
    observationTips:
      "M51 lies about 2-3° below Alkaid, the star at the tip of the Big Dipper's handle. A low-power eyepiece shows a faint double patch; higher magnification under dark skies reveals hints of spiral structure. An 8-inch or larger telescope and averted vision help.",
    history:
      "In 1845, William Parsons, the third Earl of Rosse, sketched the spiral structure of M51, the first nebula in which such a pattern was recognised.",
    image: {
      src: "/images/catalog/whirlpool-galaxy.jpg",
      alt: "The Whirlpool Galaxy's sweeping spiral arms linked to a smaller yellowish companion galaxy",
    },
    sources: [
      {
        label: "NASA Science: The Whirlpool Galaxy, Visible and X-Ray Views",
        url: "https://science.nasa.gov/svs/the-whirlpool-galaxy-visible-and-x-ray-views/",
      },
      {
        label: "NASA Science: Out of This Whirl — M51 and Companion Galaxy",
        url: "https://science.nasa.gov/asset/hubble/out-of-this-whirl-the-whirlpool-galaxy-m51-and-companion-galaxy",
      },
      {
        label: "NASA Science: APOD — M51, the Whirlpool Galaxy",
        url: "https://science.nasa.gov/image-article/apod-2026-january-14-m51-the-whirlpool-galaxy/",
      },
      {
        label: "NASA Science: Messier 51 (Whirlpool Galaxy)",
        url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-51/",
      },
    ],
    relatedIds: ["andromeda-galaxy", "hercules-cluster", "orion-nebula"],
    sky: { kind: "fixed", raDeg: 202.47, decDeg: 47.195, magnitude: 8.4, renderAs: "deep-sky" },
    quiz: [
      {
        id: "whirlpool-galaxy-q1",
        prompt: "What is the Whirlpool Galaxy famous for?",
        options: [
          "Its clear face-on spiral arms shaped by a companion galaxy",
          "Being the nearest galaxy to Earth",
          "Being visible as a bright disk to the naked eye",
          "Exploding as a supernova in 1845",
        ],
        correctIndex: 0,
        explanation:
          "M51 is a grand-design spiral whose prominent arms are shaped by its gravitational interaction with the companion NGC 5195.",
        difficulty: "easy",
      },
      {
        id: "whirlpool-galaxy-q2",
        prompt: "Which small companion galaxy interacts with the Whirlpool Galaxy?",
        options: ["M32", "NGC 5195", "NGC 6530", "M110"],
        correctIndex: 1,
        explanation: "The yellowish companion NGC 5195 is connected to the end of one of M51's spiral arms.",
        difficulty: "easy",
      },
      {
        id: "whirlpool-galaxy-q3",
        prompt: "In which constellation is the Whirlpool Galaxy?",
        options: ["Andromeda", "Ursa Major", "Canes Venatici", "Taurus"],
        correctIndex: 2,
        explanation:
          "M51 lies in Canes Venatici, the Hunting Dogs, just below the handle of the Big Dipper in neighbouring Ursa Major.",
        difficulty: "easy",
      },
      {
        id: "whirlpool-galaxy-q4",
        prompt: "What do you need to see the Whirlpool Galaxy's spiral structure visually?",
        options: [
          "A full Moon and the naked eye",
          "A small telescope in a brightly lit city",
          "A pair of solar-filtered binoculars",
          "A telescope of 6-8 inches or more under dark skies",
        ],
        correctIndex: 3,
        explanation:
          "M51's spiral arms have low surface brightness, so a larger telescope and a dark, moonless sky are needed to glimpse structure.",
        difficulty: "medium",
      },
      {
        id: "whirlpool-galaxy-q5",
        prompt: "Who sketched the Whirlpool Galaxy's spiral structure in 1845?",
        options: ["William Herschel", "Edwin Hubble", "William Parsons, the Earl of Rosse", "Charles Messier"],
        correctIndex: 2,
        explanation:
          "Lord Rosse's Leviathan telescope revealed the spiral shape of M51, the first nebula in which such a pattern was recognised.",
        difficulty: "medium",
      },
    ],
  },
];
