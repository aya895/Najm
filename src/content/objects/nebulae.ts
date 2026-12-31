import type { CatalogObject } from "@/features/catalog/types";

export const nebulaObjects: CatalogObject[] = [
  {
    id: "orion-nebula",
    name: "Orion Nebula (M42)",
    category: "nebulae",
    requiredLevel: 3,
    sortOrder: 7,
    kind: "nebula",
    tagline: "The nearest large stellar nursery, glowing in Orion's sword.",
    description:
      "The Orion Nebula is a vast interstellar cloud of gas and dust in Orion's sword, about 1,340 light-years away by modern estimates; NASA's Hubble Messier catalog lists roughly 1,500. It is the nearest large star-forming region to Earth and shines at about magnitude 4.0, bright enough to see with the naked eye from a dark site as a fuzzy star.\n\nAt its heart is the Trapezium, a cluster of hot, young stars whose intense ultraviolet light ionizes surrounding hydrogen and makes the gas glow. The nebula is a stellar nursery: Hubble and other telescopes have found dusty disks around young stars there, where planets may be forming. The glowing cloud spans roughly 24 light-years and is part of the much larger Orion Molecular Cloud Complex.",
    distanceText:
      "About 1,340 light-years away by modern estimates; NASA's Hubble Messier catalog lists roughly 1,500 light-years.",
    magnitude: 4.0,
    magnitudeNote:
      "Integrated visual magnitude about 4.0; the nebula appears as a small fuzzy patch to the naked eye under dark skies.",
    constellation: "Orion",
    bestViewing:
      "On winter evenings in the Northern Hemisphere (December-February), when Orion is high and the nebula sits below the belt. From the Southern Hemisphere it is best on summer evenings.",
    observationTips:
      "Find Orion's belt and look down into the sword; the middle 'star' is the nebula. Binoculars show a glowing cloud around it, and a small telescope at low to medium power reveals the Trapezium and hints of grey-green gas. A nebula filter under dark skies adds contrast.",
    history:
      "Charles Messier catalogued the Orion Nebula as M42 in 1764. It is one of the few deep-sky objects visible to the unaided eye.",
    image: {
      src: "/images/catalog/orion-nebula.jpg",
      alt: "The Orion Nebula glowing in pink and purple gas with dark dust lanes and bright young stars",
    },
    sources: [
      {
        label: "NASA Science: Messier 42 (Orion Nebula)",
        url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/",
      },
      {
        label: "NASA Science: A Flame in the Sky — The Orion Nebula",
        url: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/a-flame-in-the-sky-the-orion-nebula/",
      },
      { label: "NASA Science: Hubble Space Telescope", url: "https://science.nasa.gov/mission/hubble/" },
    ],
    relatedIds: ["orion", "betelgeuse", "lagoon-nebula"],
    sky: { kind: "fixed", raDeg: 83.822, decDeg: -5.391, magnitude: 4.0, renderAs: "deep-sky" },
    quiz: [
      {
        id: "orion-nebula-q1",
        prompt: "What is the Orion Nebula?",
        options: [
          "A star cluster in Taurus",
          "A star-forming cloud of gas and dust",
          "A spiral galaxy",
          "A supernova remnant",
        ],
        correctIndex: 1,
        explanation: "The Orion Nebula is a vast star-forming region, the nearest large stellar nursery to Earth.",
        difficulty: "easy",
      },
      {
        id: "orion-nebula-q2",
        prompt: "Where is the Orion Nebula located within Orion?",
        options: ["In Orion's belt", "At Orion's foot", "At Orion's shoulder", "In Orion's sword"],
        correctIndex: 3,
        explanation: "The nebula sits in the sword hanging below Orion's three belt stars.",
        difficulty: "easy",
      },
      {
        id: "orion-nebula-q3",
        prompt: "What is the Trapezium?",
        options: [
          "A group of hot young stars at the nebula's heart",
          "A dark dust lane crossing Orion's belt",
          "A pair of white dwarf stars",
          "A ring of gas around Betelgeuse",
        ],
        correctIndex: 0,
        explanation: "The Trapezium is the young star cluster whose ultraviolet light makes the Orion Nebula glow.",
        difficulty: "easy",
      },
      {
        id: "orion-nebula-q4",
        prompt: "What is a good way to view the Orion Nebula from a dark site?",
        options: [
          "With a solar filter over a telescope",
          "By looking at Orion's belt at high magnification",
          "With binoculars or a small telescope aimed at Orion's sword",
          "Only during a total lunar eclipse",
        ],
        correctIndex: 2,
        explanation:
          "The nebula is bright enough for binoculars and small telescopes; look in the sword below the belt.",
        difficulty: "medium",
      },
      {
        id: "orion-nebula-q5",
        prompt: "Which catalogue number did Charles Messier assign to the Orion Nebula in 1764?",
        options: ["M13", "M31", "M45", "M42"],
        correctIndex: 3,
        explanation: "The Orion Nebula is Messier 42, catalogued by Charles Messier in 1764.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "ring-nebula",
    name: "Ring Nebula (M57)",
    category: "nebulae",
    requiredLevel: 8,
    sortOrder: 17,
    kind: "nebula",
    tagline: "A glowing smoke ring in Lyra, the expelled shell of a dying Sun-like star.",
    description:
      "The Ring Nebula is a planetary nebula in the constellation Lyra, about 2,570 light-years away according to Gaia measurements of its central star; NASA's Messier catalog gives a round 2,000 light-years. Despite the name, it has nothing to do with planets: it is the expanding shell of gas thrown off by a Sun-like star late in its life. Ultraviolet light from the exposed white-dwarf core makes the gas glow.\n\nThe nebula looks like a tiny oval ring or smoke ring through a telescope. Its greenish and blue-grey tones come from different gases, while the central star is faint and often hard to see visually. The Ring spans roughly a light-year across and is still expanding. It lies roughly midway between the bright stars Sheliak and Sulafat in Lyra.",
    distanceText:
      "About 2,570 light-years away based on Gaia measurements of its central star; NASA's Messier catalog lists about 2,000 light-years.",
    magnitude: 8.8,
    magnitudeNote:
      "Integrated visual magnitude about 8.8; the ring is small and has low surface brightness, so dark skies and a telescope are needed.",
    constellation: "Lyra",
    bestViewing:
      "On summer and early autumn evenings in the Northern Hemisphere (July-September), when Lyra is high overhead. Look between the bright stars Sheliak and Sulafat.",
    observationTips:
      "First find Vega and the small parallelogram of Lyra, then locate M57 between Sheliak and Sulafat. Start at low power to find its tiny grey-green oval, then increase magnification to see the ring shape. A nebula filter and moonless skies help, but the central star is usually too faint for amateur telescopes.",
    history:
      "The Ring Nebula was discovered in 1779 by French astronomer Antoine Darquier de Pellepoix, and Charles Messier added it to his catalog the same year.",
    image: {
      src: "/images/catalog/ring-nebula.jpg",
      alt: "The Ring Nebula's glowing oval ring of green, blue and red gas around a faint central star",
    },
    sources: [
      {
        label: "NASA Science: Messier 57 (Ring Nebula)",
        url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-57/",
      },
      { label: "NASA Science: Hubble Space Telescope", url: "https://science.nasa.gov/mission/hubble/" },
      { label: "NASA Science: James Webb Space Telescope", url: "https://science.nasa.gov/mission/webb/" },
    ],
    relatedIds: ["lagoon-nebula", "orion-nebula", "hercules-cluster"],
    sky: { kind: "fixed", raDeg: 283.396, decDeg: 33.029, magnitude: 8.8, renderAs: "deep-sky" },
    quiz: [
      {
        id: "ring-nebula-q1",
        prompt: "What kind of object is the Ring Nebula?",
        options: ["A spiral galaxy", "An open star cluster", "A planetary nebula", "A comet"],
        correctIndex: 2,
        explanation: "The Ring Nebula is a planetary nebula, an expanding shell of gas shed by a dying Sun-like star.",
        difficulty: "easy",
      },
      {
        id: "ring-nebula-q2",
        prompt: "What is the Ring Nebula's central star?",
        options: ["A hot white dwarf", "A red supergiant", "A brown dwarf", "A neutron star"],
        correctIndex: 0,
        explanation:
          "The exposed core of the dying star is a hot white dwarf whose ultraviolet light makes the gas glow.",
        difficulty: "easy",
      },
      {
        id: "ring-nebula-q3",
        prompt: "In which constellation is the Ring Nebula?",
        options: ["Cygnus", "Lyra", "Orion", "Hercules"],
        correctIndex: 1,
        explanation: "M57 lies in Lyra, roughly midway between the stars Sheliak and Sulafat.",
        difficulty: "easy",
      },
      {
        id: "ring-nebula-q4",
        prompt: "What should you expect when you first find the Ring Nebula in a telescope?",
        options: [
          "A large, colourful ring filling the eyepiece",
          "A bright star with visible rings like Saturn",
          "A diffuse cloud larger than the Moon",
          "A tiny grey-green oval at low power",
        ],
        correctIndex: 3,
        explanation:
          "Visually M57 is small and subtle; its colours are far fainter than in photographs, and its ring shape appears at higher power.",
        difficulty: "medium",
      },
      {
        id: "ring-nebula-q5",
        prompt: "Who discovered the Ring Nebula in 1779?",
        options: ["William Herschel", "Edmond Halley", "Antoine Darquier de Pellepoix", "Giovanni Hodierna"],
        correctIndex: 2,
        explanation:
          "French astronomer Antoine Darquier de Pellepoix discovered M57 in 1779; Messier catalogued it soon after.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "lagoon-nebula",
    name: "Lagoon Nebula (M8)",
    category: "nebulae",
    requiredLevel: 9,
    sortOrder: 19,
    kind: "nebula",
    tagline: "A glowing star-forming lagoon in Sagittarius, split by a dark dust lane.",
    description:
      "The Lagoon Nebula is a large emission nebula in the constellation Sagittarius, roughly 4,100-5,200 light-years away depending on the measurement; NASA's Messier catalog lists about 5,200. It is a stellar nursery where hot, young stars sculpt and illuminate surrounding hydrogen gas, making the cloud glow pink-red in photographs. A dark lane of dust divides the brighter part of the nebula, giving it the appearance of a lagoon.\n\nThe nebula is closely associated with the open star cluster NGC 6530, whose young stars formed within the cloud. From a dark site the Lagoon is faintly visible to the naked eye as a small patch above the spout of the Teapot asterism. Binoculars show a glowing haze and some stars; photographs reveal its full colour and dark lanes.",
    distanceText:
      "Roughly 4,100-5,200 light-years away; NASA's Messier catalog lists about 5,200 light-years, while some modern estimates are closer to 4,100-4,300.",
    magnitude: 6.0,
    magnitudeNote:
      "Integrated visual magnitude about 6.0; it is a diffuse object, so dark skies matter more than the raw magnitude suggests.",
    constellation: "Sagittarius",
    bestViewing:
      "On summer evenings in the Northern Hemisphere, best around August, when Sagittarius is highest. It is low from far northern latitudes but well placed from the southern United States and the Southern Hemisphere.",
    observationTips:
      "From a dark site, find the Teapot of Sagittarius and look just above its spout. Binoculars show a hazy glow with the cluster NGC 6530; a telescope at low power with a nebula filter brings out more contrast. Avoid moonlight and light pollution, which wash out this diffuse object.",
    history:
      "Giovanni Battista Hodierna discovered the Lagoon Nebula in 1654. Charles Messier catalogued it as M8 in 1764.",
    image: {
      src: "/images/catalog/lagoon-nebula.jpg",
      alt: "The Lagoon Nebula glowing pink and red, crossed by a dark lane of dust with a cluster of stars",
    },
    sources: [
      {
        label: "NASA Science: Messier 8 (Lagoon Nebula)",
        url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-8/",
      },
      {
        label: "NASA Science: Star Clusters Inside the Universe's Stellar Collections",
        url: "https://science.nasa.gov/universe/star-clusters-inside-the-universes-stellar-collections/",
      },
      { label: "NASA Science: Hubble Space Telescope", url: "https://science.nasa.gov/mission/hubble/" },
    ],
    relatedIds: ["orion-nebula", "ring-nebula", "scorpius"],
    sky: { kind: "fixed", raDeg: 270.904, decDeg: -24.383, magnitude: 6.0, renderAs: "deep-sky" },
    quiz: [
      {
        id: "lagoon-nebula-q1",
        prompt: "What is the Lagoon Nebula?",
        options: [
          "A star-forming emission nebula",
          "A globular star cluster",
          "A spiral galaxy",
          "A supernova remnant",
        ],
        correctIndex: 0,
        explanation: "The Lagoon Nebula is an emission nebula where hot young stars light up surrounding gas.",
        difficulty: "easy",
      },
      {
        id: "lagoon-nebula-q2",
        prompt: "In which constellation is the Lagoon Nebula?",
        options: ["Orion", "Scorpius", "Sagittarius", "Taurus"],
        correctIndex: 2,
        explanation: "M8 lies in Sagittarius, near the Teapot asterism.",
        difficulty: "easy",
      },
      {
        id: "lagoon-nebula-q3",
        prompt: "Which young star cluster is associated with the Lagoon Nebula?",
        options: ["The Pleiades", "The Trapezium", "M13", "NGC 6530"],
        correctIndex: 3,
        explanation: "The young open cluster NGC 6530 formed within the Lagoon Nebula and appears embedded in it.",
        difficulty: "easy",
      },
      {
        id: "lagoon-nebula-q4",
        prompt: "When using binoculars to observe the Lagoon Nebula from a dark site, what are you most likely to see?",
        options: [
          "A sharply defined ring with a central star",
          "A tiny blue-green disk like a planet",
          "A glowing hazy patch with embedded stars",
          "A bright streak moving against the stars",
        ],
        correctIndex: 2,
        explanation:
          "Binoculars reveal a diffuse glowing haze containing the cluster NGC 6530; photographs show far more colour.",
        difficulty: "medium",
      },
      {
        id: "lagoon-nebula-q5",
        prompt: "Who discovered the Lagoon Nebula in 1654?",
        options: ["Galileo Galilei", "Giovanni Battista Hodierna", "Charles Messier", "Edmond Halley"],
        correctIndex: 1,
        explanation:
          "Giovanni Battista Hodierna discovered M8 in 1654, more than a century before Messier catalogued it.",
        difficulty: "medium",
      },
    ],
  },
];
