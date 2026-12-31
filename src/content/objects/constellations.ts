import type { CatalogObject } from "@/features/catalog/types";

export const constellationObjects: CatalogObject[] = [
  {
    id: "orion",
    name: "Orion",
    category: "constellations",
    requiredLevel: 2,
    sortOrder: 5,
    kind: "constellation",
    tagline: "The Hunter, a winter landmark whose belt and sword lead to the Orion Nebula.",
    description:
      "Orion is one of the most recognisable constellations, straddling the celestial equator and visible from almost anywhere on Earth. Its bright pattern is dominated by two supergiants: Betelgeuse, an orange-red star marking one shoulder, and Rigel, a blue-white star at one foot. Three stars in a row — Alnitak, Alnilam and Mintaka — form Orion's Belt, with a sword hanging below.\n\nThe sword contains the Orion Nebula (M42), a nearby stellar nursery visible to the naked eye from dark sites. The constellation is not a single group in space: its bright stars lie at different distances, from about 240 to more than 1,300 light-years away. They appear together only because they lie along similar directions from Earth.",
    distanceText:
      "Its bright stars range from about 240 to more than 1,300 light-years away. A constellation is a pattern on the sky, not a single object, so it has no single distance.",
    magnitude: null,
    magnitudeNote:
      "Not meaningful as a single value: a constellation is a sky region containing many stars of different brightness. Orion's brightest stars include Rigel and Betelgeuse, both near first magnitude.",
    constellation: "Orion",
    bestViewing:
      "On winter evenings in the Northern Hemisphere (December-February), when Orion rides high in the sky. From the Southern Hemisphere it is best seen on summer evenings.",
    observationTips:
      "Let your eyes adapt, then find the three belt stars. Use the belt to star-hop to Sirius and Aldebaran. From a dark site, binoculars show the Orion Nebula in the sword, while a telescope reveals its four brightest young stars, the Trapezium.",
    history:
      "In Greek mythology Orion was a giant hunter. After a scorpion killed him, both were placed in the sky on opposite sides, so Orion sets as Scorpius rises.",
    image: {
      src: "/images/catalog/orion.jpg",
      alt: "The constellation Orion showing its bright shoulder stars, three-star belt and glowing sword",
    },
    sources: [
      {
        label: "NASA Science: Discovering the Universe Through the Constellation Orion",
        url: "https://science.nasa.gov/universe/discovering-the-universe-through-the-constellation-orion",
      },
      {
        label: "NASA Science: Check Your Sky Quality with Orion",
        url: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/check-your-sky-quality-with-orion/",
      },
      {
        label: "IAU: Astronomy FAQs — Constellations",
        url: "https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx",
      },
    ],
    relatedIds: ["betelgeuse", "orion-nebula", "sirius"],
    sky: { kind: "fixed", raDeg: 83.0, decDeg: -1.2, magnitude: 1.6, renderAs: "marker" },
    quiz: [
      {
        id: "orion-q1",
        prompt: "Which orange-red star marks one shoulder of Orion?",
        options: ["Rigel", "Betelgeuse", "Sirius", "Polaris"],
        correctIndex: 1,
        explanation:
          "Betelgeuse is the orange-red supergiant at Orion's shoulder, while blue-white Rigel marks a foot.",
        difficulty: "easy",
      },
      {
        id: "orion-q2",
        prompt: "What are Alnitak, Alnilam and Mintaka better known as?",
        options: ["Orion's sword", "The Seven Sisters", "Orion's Belt", "The Big Dipper"],
        correctIndex: 2,
        explanation: "These three stars form the prominent row across Orion's middle known as Orion's Belt.",
        difficulty: "easy",
      },
      {
        id: "orion-q3",
        prompt: "Which constellation contains the Orion Nebula?",
        options: ["Orion", "Taurus", "Canis Major", "Scorpius"],
        correctIndex: 0,
        explanation: "The Orion Nebula shines in the sword hanging below Orion's belt.",
        difficulty: "easy",
      },
      {
        id: "orion-q4",
        prompt: "Where should you look to find the Orion Nebula through binoculars?",
        options: [
          "At the tip of Rigel",
          "Along Orion's belt",
          "Near the star Sirius",
          "In the sword hanging below the belt",
        ],
        correctIndex: 3,
        explanation: "The nebula appears as a hazy patch in Orion's sword, below the three belt stars.",
        difficulty: "medium",
      },
      {
        id: "orion-q5",
        prompt: "In Greek myth, what creature killed Orion before both were placed in the sky?",
        options: ["A lion", "A bull", "A scorpion", "A dragon"],
        correctIndex: 2,
        explanation:
          "A scorpion killed Orion; the two were placed on opposite sides of the sky, becoming Orion and Scorpius.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "ursa-major",
    name: "Ursa Major",
    category: "constellations",
    requiredLevel: 6,
    sortOrder: 13,
    kind: "constellation",
    tagline: "The Great Bear, home of the Big Dipper and its famous pointer stars.",
    description:
      "Ursa Major, the Great Bear, is the largest constellation in the northern sky. Its best-known feature is the Big Dipper, an asterism of seven bright stars that outlines the bear's hindquarters and long tail. In much of the northern United States, Canada and Europe the Dipper never sets, making it a year-round signpost. Its pointer stars, Merak and Dubhe, lead the eye to Polaris.\n\nUrsa Major is much larger than the Dipper alone. Its stars are not all at the same distance: five of the Dipper's middle stars form the Ursa Major Moving Group about 75-80 light-years away, while other bright members lie farther off. The Bear also contains several bright galaxies, including M81 and M82, popular targets for telescopes under dark skies.",
    distanceText:
      "Its stars lie at very different distances. Five of the Big Dipper's middle stars share motion as the Ursa Major Moving Group about 75-80 light-years away, while the end stars are farther. A constellation is not a single object.",
    magnitude: null,
    magnitudeNote:
      "Not meaningful as a single value: a constellation is a sky region with many stars. Ursa Major's brightest stars, including Alioth and Dubhe, shine near magnitude 1.8-2.0.",
    constellation: "Ursa Major",
    bestViewing:
      "On spring evenings in the Northern Hemisphere (March-May), when the Big Dipper rides high overhead. Much of Ursa Major stays above the horizon year-round for observers across Canada, northern Europe and the northern United States.",
    observationTips:
      "Use the Big Dipper's pointer stars, Merak and Dubhe, to find Polaris. Look for Mizar and Alcor as a naked-eye pair in the handle. Under dark skies, a telescope reveals the galaxies M81 and M82 near the bear's head.",
    history:
      "Ursa Major is Latin for 'Greater Bear.' In Greek mythology the bear is often identified with Callisto, a nymph transformed by Zeus and placed among the stars.",
    image: {
      src: "/images/catalog/ursa-major.jpg",
      alt: "The Big Dipper and surrounding stars of Ursa Major in a dark night sky",
    },
    sources: [
      {
        label: "NASA Science: What Are Asterisms?",
        url: "https://science.nasa.gov/solar-system/what-are-asterisms/",
      },
      {
        label: "NASA Science: APOD — The Big Dipper",
        url: "https://science.nasa.gov/image-article/apod-2013-april-21-the-big-dipper/",
      },
      {
        label: "IAU: Astronomy FAQs — Constellations",
        url: "https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx",
      },
    ],
    relatedIds: ["polaris", "cassiopeia", "whirlpool-galaxy"],
    sky: { kind: "fixed", raDeg: 165.0, decDeg: 55.0, magnitude: 2.0, renderAs: "marker" },
    quiz: [
      {
        id: "ursa-major-q1",
        prompt: "What is the Big Dipper?",
        options: ["A constellation", "A star cluster", "An asterism within Ursa Major", "Another name for Polaris"],
        correctIndex: 2,
        explanation:
          "The Big Dipper is a recognised star pattern, or asterism, inside the larger constellation Ursa Major.",
        difficulty: "easy",
      },
      {
        id: "ursa-major-q2",
        prompt: "Which two Big Dipper stars are used as pointers to Polaris?",
        options: ["Mizar and Alcor", "Merak and Dubhe", "Alioth and Megrez", "Betelgeuse and Rigel"],
        correctIndex: 1,
        explanation:
          "A line drawn from Merak through Dubhe, the two stars at the end of the bowl, points toward Polaris.",
        difficulty: "easy",
      },
      {
        id: "ursa-major-q3",
        prompt: "What does the Latin name Ursa Major mean?",
        options: ["Great Bear", "Little Bear", "Hunter", "Queen"],
        correctIndex: 0,
        explanation: "Ursa Major is Latin for 'Greater Bear,' the constellation that contains the Big Dipper.",
        difficulty: "easy",
      },
      {
        id: "ursa-major-q4",
        prompt: "What do you need to see the galaxies M81 and M82 in Ursa Major?",
        options: [
          "A full Moon and the naked eye",
          "A radio telescope",
          "A solar filter",
          "A telescope or binoculars under dark skies",
        ],
        correctIndex: 3,
        explanation:
          "M81 and M82 are faint galaxies best seen with optical aid from a dark site away from light pollution.",
        difficulty: "medium",
      },
      {
        id: "ursa-major-q5",
        prompt: "In Greek mythology, which nymph was transformed into the Great Bear?",
        options: ["Andromeda", "Callisto", "Cassiopeia", "Ariadne"],
        correctIndex: 1,
        explanation:
          "Callisto, a nymph in Greek myth, was transformed into a bear and placed in the sky as Ursa Major.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "cassiopeia",
    name: "Cassiopeia",
    category: "constellations",
    requiredLevel: 10,
    sortOrder: 20,
    kind: "constellation",
    tagline: "The Queen, a circumpolar W of bright stars set against the Milky Way.",
    description:
      "Cassiopeia is a northern constellation easily recognised by its distinctive W or M shape, formed by five bright stars. It lies in a rich part of the Milky Way and is circumpolar from much of the northern hemisphere, so it never sets for many observers. Its brightest stars include Schedar, Caph and Gamma Cassiopeiae, an unstable blue-white star whose brightness has changed in historical records.\n\nThe constellation also holds Tycho's Supernova Remnant, the debris of a star that exploded in 1572 and was studied by Tycho Brahe, and Cassiopeia A, a much younger supernova remnant about 11,000 light-years away. Its W shape makes it a useful signpost for finding nearby Andromeda and Perseus.",
    distanceText:
      "Its five bright W stars lie at very different distances, from roughly 50 to 550 light-years away, so the shape is a line-of-sight pattern rather than a physical group.",
    magnitude: null,
    magnitudeNote:
      "Not meaningful as a single value: the W is formed by five separate stars with magnitudes around 2-3. The brightest are Schedar and Caph, both near magnitude 2.2.",
    constellation: "Cassiopeia",
    bestViewing:
      "On autumn and winter evenings in the Northern Hemisphere, when Cassiopeia is high overhead. It is circumpolar from much of Canada, northern Europe and the northern United States, so it never sets there.",
    observationTips:
      "Face north on an autumn evening and look for the W (or M) shape. From a dark site, scan the surrounding Milky Way with binoculars for star clusters and nebulae. The middle star, Gamma Cassiopeiae, is a useful reference point for the pattern.",
    history:
      "In Greek mythology Cassiopeia was a vain queen, mother of Andromeda, who was placed in the sky. In Arabic astronomy its W pattern was known as al-Kaff al-Khadib, 'the henna-dyed hand.'",
    image: {
      src: "/images/catalog/cassiopeia.jpg",
      alt: "Cassiopeia's W-shaped pattern of bright stars in a starry night sky",
    },
    sources: [
      {
        label: "NASA Science: February 2024 Night Sky Notes",
        url: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/feb2024-night-sky-notes/",
      },
      {
        label: "NASA Science: Hubble Captures the Ghost of Cassiopeia",
        url: "https://science.nasa.gov/missions/hubble/hubble-captures-the-ghost-of-cassiopeia/",
      },
      {
        label: "IAU: Astronomy FAQs — Constellations",
        url: "https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx",
      },
    ],
    relatedIds: ["ursa-major", "andromeda-galaxy", "polaris"],
    sky: { kind: "fixed", raDeg: 14.0, decDeg: 60.0, magnitude: 2.2, renderAs: "marker" },
    quiz: [
      {
        id: "cassiopeia-q1",
        prompt: "What shape makes Cassiopeia easy to recognise?",
        options: ["A perfect square", "A W or M shape", "A long straight line", "A cross"],
        correctIndex: 1,
        explanation:
          "Five bright stars outline Cassiopeia's familiar W shape, which looks like an M when the constellation is upside down.",
        difficulty: "easy",
      },
      {
        id: "cassiopeia-q2",
        prompt: "Why is Cassiopeia visible on many northern nights throughout the year?",
        options: [
          "It is circumpolar from many northern locations",
          "It is brighter than the Sun",
          "It lies exactly on the equator",
          "It orbits Earth",
        ],
        correctIndex: 0,
        explanation:
          "Cassiopeia circles close to the north celestial pole, so it stays above the horizon from many northern locations.",
        difficulty: "easy",
      },
      {
        id: "cassiopeia-q3",
        prompt: "Which famous supernova was observed in Cassiopeia in 1572?",
        options: ["Kepler's Supernova", "The Crab Supernova", "Tycho's Supernova", "The Great Comet of 1577"],
        correctIndex: 2,
        explanation:
          "Tycho Brahe studied the bright new star that appeared in Cassiopeia in 1572, now called Tycho's Supernova.",
        difficulty: "easy",
      },
      {
        id: "cassiopeia-q4",
        prompt: "What makes Cassiopeia a particularly rewarding region to scan with binoculars from a dark site?",
        options: [
          "It contains the Orion Nebula",
          "It contains no stars fainter than magnitude 2",
          "It is always directly overhead at the equator",
          "It lies along the Milky Way",
        ],
        correctIndex: 3,
        explanation:
          "Cassiopeia sits in a star-rich stretch of the Milky Way, so binoculars reveal many clusters and star fields.",
        difficulty: "medium",
      },
      {
        id: "cassiopeia-q5",
        prompt: "What does the Arabic name for Cassiopeia's W, al-Kaff al-Khadib, mean?",
        options: ["The henna-dyed hand", "The queen's crown", "The great bear", "The scorpion's heart"],
        correctIndex: 0,
        explanation:
          "Al-Kaff al-Khadib means 'the henna-dyed hand,' describing the five-star pattern as an outstretched hand.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "scorpius",
    name: "Scorpius",
    category: "constellations",
    requiredLevel: 11,
    sortOrder: 22,
    kind: "constellation",
    tagline: "The Scorpion, a zodiac constellation anchored by the red supergiant Antares.",
    description:
      "Scorpius is a zodiac constellation in the southern sky, shaped like the scorpion of Greek mythology. Its brightest star, Antares, is a red supergiant about 550 light-years away that marks the scorpion's heart. Antares is hundreds of times wider than the Sun and shines with a warm orange-red colour. Around it lie other bright stars, including Shaula and Lesath at the tip of the stinger.\n\nThe scorpion's tail curls through a rich region of the Milky Way, where observers can find the open clusters M6 and M7 and the globular cluster M4. Scorpius is best seen from the Southern Hemisphere, but its brightest stars rise low above the southern horizon on summer evenings for many northern observers. In myth, the scorpion killed Orion, and the two constellations never share the sky at once.",
    distanceText:
      "Its bright stars lie at a wide range of distances: Antares is about 550 light-years away, while the other stars of the scorpion are at different distances. A constellation is a sky pattern, not a single object.",
    magnitude: null,
    magnitudeNote:
      "Not meaningful as a single value: the brightest star, Antares, varies around magnitude 1.0, while the other bright stars range from roughly magnitude 1.6 to 3.",
    constellation: "Scorpius",
    bestViewing:
      "On summer evenings in the Northern Hemisphere (June-August), low above the southern horizon. It is highest and most rewarding from the Southern Hemisphere.",
    observationTips:
      "Look for Antares's orange-red colour to pick out the scorpion's heart. From a dark site, sweep the tail with binoculars to find the open clusters M6 and M7, and look for the globular cluster M4 just west of Antares. A clear, unobstructed southern horizon is essential from northern latitudes.",
    history:
      "In Greek mythology Scorpius is the scorpion sent to kill the hunter Orion; the two were placed on opposite sides of the sky. In Arabic astronomy Antares was called Qalb al-Aqrab, 'the heart of the scorpion.'",
    image: {
      src: "/images/catalog/scorpius.jpg",
      alt: "The curved tail and bright stars of Scorpius, with orange Antares glowing near the centre",
    },
    sources: [
      {
        label: "NASA Science: July 2025 Night Sky Notes",
        url: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/july2025-night-sky-notes/",
      },
      {
        label: "IAU: Astronomy FAQs — Constellations",
        url: "https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx",
      },
      {
        label: "IAU: Astronomy FAQs — Star Names",
        url: "https://www.iau.org/IAU/Astronomy-FAQs/Star-Names.aspx",
      },
    ],
    relatedIds: ["orion", "lagoon-nebula", "sagittarius-a-star"],
    sky: { kind: "fixed", raDeg: 252.0, decDeg: -30.0, magnitude: 2.0, renderAs: "marker" },
    quiz: [
      {
        id: "scorpius-q1",
        prompt: "Which bright red star marks the heart of Scorpius?",
        options: ["Rigel", "Antares", "Sirius", "Aldebaran"],
        correctIndex: 1,
        explanation: "Antares is the orange-red supergiant at the centre of Scorpius, marking the scorpion's heart.",
        difficulty: "easy",
      },
      {
        id: "scorpius-q2",
        prompt: "Scorpius belongs to which group of constellations through which the Sun and planets appear to move?",
        options: ["The circumpolar constellations", "The Summer Triangle", "The zodiac", "The Messier list"],
        correctIndex: 2,
        explanation:
          "Scorpius is one of the zodiac constellations, lying along the ecliptic path the Sun appears to follow.",
        difficulty: "easy",
      },
      {
        id: "scorpius-q3",
        prompt: "Where is Scorpius best seen?",
        options: [
          "From the Southern Hemisphere, and low in the southern sky on northern summer evenings",
          "Overhead at the North Pole",
          "Only in winter from northern Canada",
          "Along the northern horizon all year",
        ],
        correctIndex: 0,
        explanation:
          "Scorpius is a southern constellation, but its brightest part rises low in the south for northern observers in summer.",
        difficulty: "easy",
      },
      {
        id: "scorpius-q4",
        prompt: "Which open clusters can binoculars reveal in the tail of Scorpius?",
        options: ["M31 and M32", "M13 and M57", "M45 and M44", "M6 and M7"],
        correctIndex: 3,
        explanation: "The open clusters M6 and M7 sit near the stinger at the end of Scorpius's curved tail.",
        difficulty: "medium",
      },
      {
        id: "scorpius-q5",
        prompt: "In Greek myth, how is Scorpius connected to Orion?",
        options: [
          "They are brothers",
          "Scorpius is the scorpion that killed Orion",
          "Orion is Scorpius's son",
          "They are the same constellation",
        ],
        correctIndex: 1,
        explanation: "The scorpion killed Orion, and both were placed in the sky on opposite sides.",
        difficulty: "medium",
      },
    ],
  },
];
