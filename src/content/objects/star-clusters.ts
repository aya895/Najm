import type { CatalogObject } from "@/features/catalog/types";

export const clusterObjects: CatalogObject[] = [
  {
    id: "pleiades",
    name: "Pleiades (M45)",
    category: "star-clusters",
    requiredLevel: 4,
    sortOrder: 9,
    kind: "cluster",
    tagline: "The Seven Sisters, a young open star cluster glowing blue in Taurus.",
    description:
      "The Pleiades, also known as M45 and the Seven Sisters, is an open star cluster in the constellation Taurus about 430-445 light-years away. It is young by astronomical standards, roughly 100 million years old, and contains more than 1,000 gravitationally bound stars. Its brightest members are hot, blue B-type stars whose light illuminates wisps of dust drifting through the cluster, creating the blue reflection nebulae seen in photographs.\n\nUnder dark skies the cluster is a striking naked-eye sight, with six or seven stars readily visible to most people and fainter members resolved in binoculars. The cluster is moving through a dusty region of the Milky Way and will gradually disperse over hundreds of millions of years. Its name comes from Greek mythology, where the Pleiades were the seven daughters of the Titan Atlas.",
    distanceText:
      "About 430-445 light-years away. NASA's Messier catalog lists about 445 light-years, while some recent studies favour roughly 430.",
    magnitude: 1.6,
    magnitudeNote:
      "Integrated visual magnitude about 1.6; the brightest individual stars shine around magnitude 3 or fainter, and several are visible to the naked eye under dark skies.",
    constellation: "Taurus",
    bestViewing:
      "On autumn and winter evenings in the Northern Hemisphere (November-January), when Taurus is high. The cluster rises in the east-northeast and is visible from most of Earth except the far southern latitudes.",
    observationTips:
      "Look for a tiny dipper-shaped group of stars near the V-shaped Hyades in Taurus. Naked-eye counts depend on sky darkness and eyesight; binoculars reveal dozens of stars and a faint blue haze. A low-power telescope shows the brighter stars, but binoculars give a wider view.",
    history:
      "In Greek mythology the Pleiades were the seven daughters of Atlas and Pleione. The cluster has been recognised by cultures around the world for millennia and is known as Subaru in Japan.",
    image: {
      src: "/images/catalog/pleiades.jpg",
      alt: "The Pleiades open star cluster, with bright blue stars glowing inside wispy blue reflection nebulae",
    },
    sources: [
      {
        label: "NASA Science: TESS Triples Size of Pleiades Star Cluster",
        url: "https://science.nasa.gov/missions/tess/nasas-tess-spacecraft-triples-size-of-pleiades-star-cluster/",
      },
      {
        label: "NASA Science: Spot the Young Stars of the Hyades and Pleiades",
        url: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/spot-the-young-stars-of-the-hyades-and-pleiades/",
      },
      {
        label: "NASA Science: Seven Sisters Get Wise",
        url: "https://science.nasa.gov/photojournal/seven-sisters-get-wise/",
      },
      {
        label: "NASA Science: Messier 45 (Pleiades)",
        url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-45/",
      },
    ],
    relatedIds: ["orion-nebula", "hercules-cluster", "sirius"],
    sky: { kind: "fixed", raDeg: 56.85, decDeg: 24.117, magnitude: 1.6, renderAs: "deep-sky" },
    quiz: [
      {
        id: "pleiades-q1",
        prompt: "What type of object are the Pleiades?",
        options: ["A globular cluster", "A planetary nebula", "An open star cluster", "A spiral galaxy"],
        correctIndex: 2,
        explanation: "The Pleiades is a young open star cluster of more than 1,000 stars in Taurus.",
        difficulty: "easy",
      },
      {
        id: "pleiades-q2",
        prompt: "In which constellation are the Pleiades?",
        options: ["Orion", "Taurus", "Ursa Major", "Cancer"],
        correctIndex: 1,
        explanation: "M45 lies in Taurus, near the V-shaped Hyades cluster.",
        difficulty: "easy",
      },
      {
        id: "pleiades-q3",
        prompt: "What type of stars dominate the brightest members of the Pleiades?",
        options: ["Hot blue stars", "Cool red supergiants", "White dwarfs", "Brown dwarfs"],
        correctIndex: 0,
        explanation: "The cluster's brightest stars are hot, blue B-type stars that light up the surrounding dust.",
        difficulty: "easy",
      },
      {
        id: "pleiades-q4",
        prompt: "What is the best instrument for exploring the Pleiades as a wide group of stars?",
        options: [
          "A high-magnification telescope with a narrow field",
          "A solar-filtered telescope",
          "Binoculars, which show dozens of stars in one field",
          "A radio telescope",
        ],
        correctIndex: 2,
        explanation:
          "Binoculars frame the whole cluster and reveal far more stars than the naked eye while keeping the group in view.",
        difficulty: "medium",
      },
      {
        id: "pleiades-q5",
        prompt: "In Greek mythology, who were the Pleiades?",
        options: [
          "Seven hunters who chased a bear",
          "Seven kings of Crete",
          "Seven daughters of Poseidon",
          "Seven daughters of Atlas",
        ],
        correctIndex: 3,
        explanation: "The Pleiades were the seven daughters of the Titan Atlas and Pleione in Greek myth.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "hercules-cluster",
    name: "Hercules Cluster (M13)",
    category: "star-clusters",
    requiredLevel: 7,
    sortOrder: 15,
    kind: "cluster",
    tagline: "A grand globular cluster of hundreds of thousands of ancient stars in Hercules.",
    description:
      "M13, the Hercules Cluster, is a globular cluster in the constellation Hercules. It is a dense, roughly spherical ball of several hundred thousand old stars about 22,000-25,000 light-years away. The cluster is roughly 12 billion years old and spans about 145 light-years across, with its stars packed far more closely toward the centre than in the solar neighbourhood. NASA's Messier catalog describes it as containing over 100,000 stars.\n\nFrom Earth, M13 shines at about magnitude 5.8, just at the edge of naked-eye visibility from a dark site. Binoculars show it as a fuzzy ball, and a telescope of 4 inches or more begins to resolve individual stars around its edges. It lies on the western side of the Keystone asterism in Hercules and is best seen on late spring and summer evenings.",
    distanceText:
      "About 22,000-25,000 light-years away. NASA's Messier catalog lists about 25,000 light-years, while some modern estimates are closer to 22,000-24,000.",
    magnitude: 5.8,
    magnitudeNote:
      "Integrated visual magnitude about 5.8; from a dark site it is just visible to the naked eye as a faint, fuzzy 'star'.",
    constellation: "Hercules",
    bestViewing:
      "On late spring and summer evenings in the Northern Hemisphere (May-July), when Hercules is high. Use a moonless night and a dark site; from mid-northern latitudes the cluster passes nearly overhead.",
    observationTips:
      "Find the Keystone trapezoid and look along its western edge, between Eta and Zeta Herculis. Binoculars show a fuzzy ball; at 100x or more a 6-inch telescope resolves stars around its edge. Dark adaptation and averted vision help.",
    history: "Edmond Halley discovered M13 in 1714, and Charles Messier added it to his catalog in 1764.",
    image: {
      src: "/images/catalog/hercules-cluster.jpg",
      alt: "The Hercules globular cluster, a dense ball of countless stars glowing brightest at its core",
    },
    sources: [
      {
        label: "NASA Science: Messier 13 (Hercules Cluster)",
        url: "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-13/",
      },
      {
        label: "NASA Science: Star Clusters Inside the Universe's Stellar Collections",
        url: "https://science.nasa.gov/universe/star-clusters-inside-the-universes-stellar-collections/",
      },
      { label: "NASA Science: Hubble Space Telescope", url: "https://science.nasa.gov/mission/hubble/" },
    ],
    relatedIds: ["pleiades", "andromeda-galaxy", "orion-nebula"],
    sky: { kind: "fixed", raDeg: 250.422, decDeg: 36.46, magnitude: 5.8, renderAs: "deep-sky" },
    quiz: [
      {
        id: "hercules-cluster-q1",
        prompt: "What kind of object is the Hercules Cluster (M13)?",
        options: ["An open star cluster", "A globular star cluster", "A planetary nebula", "A spiral galaxy"],
        correctIndex: 1,
        explanation: "M13 is a globular cluster, a dense, gravitationally bound ball of old stars.",
        difficulty: "easy",
      },
      {
        id: "hercules-cluster-q2",
        prompt: "In which constellation is M13?",
        options: ["Hercules", "Lyra", "Orion", "Taurus"],
        correctIndex: 0,
        explanation: "The Hercules Cluster sits on the western side of the Keystone asterism in Hercules.",
        difficulty: "easy",
      },
      {
        id: "hercules-cluster-q3",
        prompt: "Roughly how old is the Hercules Cluster?",
        options: [
          "About 100 million years",
          "About 1 billion years",
          "About 4.6 billion years",
          "About 12 billion years",
        ],
        correctIndex: 3,
        explanation: "M13's stars are roughly 12 billion years old, making the cluster a relic of the early Milky Way.",
        difficulty: "easy",
      },
      {
        id: "hercules-cluster-q4",
        prompt: "What does M13 look like through binoculars from a dark site?",
        options: [
          "A bright, colourful ring",
          "A streak with a tail",
          "A fuzzy ball of light",
          "A blue-green planet-like disk",
        ],
        correctIndex: 2,
        explanation:
          "Binoculars show M13 as a small, round, fuzzy glow; a larger telescope is needed to resolve individual stars.",
        difficulty: "medium",
      },
      {
        id: "hercules-cluster-q5",
        prompt: "Who discovered the Hercules Cluster in 1714?",
        options: ["Edmond Halley", "Charles Messier", "William Herschel", "Edwin Hubble"],
        correctIndex: 0,
        explanation: "Edmond Halley discovered M13 in 1714; Charles Messier catalogued it fifty years later.",
        difficulty: "medium",
      },
    ],
  },
];
