import type { CatalogObject } from "@/features/catalog/types";

export const starObjects: CatalogObject[] = [
  {
    id: "sirius",
    name: "Sirius",
    category: "stars",
    requiredLevel: 1,
    sortOrder: 3,
    kind: "star",
    tagline: "The brightest star in Earth's night sky, a blue-white pair in Canis Major.",
    description:
      "Sirius is the brightest star in Earth's night sky, shining at apparent magnitude -1.46 in the constellation Canis Major. It lies about 8.6 light-years away and is actually a binary system. The bright primary, Sirius A, is a blue-white main-sequence star roughly twice as massive as the Sun. Its faint companion, Sirius B, is a white dwarf about the size of Earth but nearly as massive as the Sun.\n\nSirius B was the first white dwarf ever identified, found in 1862 from irregularities in Sirius A's motion. The two stars orbit each other roughly every 50 years. Because Sirius is close and bright, it twinkles strongly when seen low in the sky. To find it, follow Orion's three belt stars down and to the left toward the southeast.",
    distanceText: "About 8.6 light-years away; it is the fifth-closest known star system to the Sun.",
    magnitude: -1.46,
    magnitudeNote: "Apparent visual magnitude -1.46; Sirius is the brightest star in Earth's night sky.",
    constellation: "Canis Major",
    bestViewing:
      "On winter evenings in the Northern Hemisphere, when Sirius climbs high from mid-northern latitudes. It is prominent on summer evenings from the Southern Hemisphere.",
    observationTips:
      "Find Orion's belt and follow the line of its three stars down and to the left to Sirius. It flashes vivid colors when low in the sky. Binoculars let you compare its blue-white color with orange-red Betelgeuse.",
    history:
      "Ancient Egyptians called the star Sothis and linked its dawn reappearance to the annual flooding of the Nile. The modern name comes from the Greek Seirios, meaning 'scorching,' and it is nicknamed the Dog Star.",
    image: {
      src: "/images/catalog/sirius.jpg",
      alt: "The brilliant blue-white star Sirius shining against a field of fainter stars",
    },
    sources: [
      {
        label: "NASA Science: The Dog Star Sirius and Its Tiny Companion",
        url: "https://science.nasa.gov/asset/hubble/the-dog-star-sirius-and-its-tiny-companion",
      },
      {
        label: "NASA Science: Measuring a White Dwarf Star",
        url: "https://science.nasa.gov/missions/hubble/measuring-a-white-dwarf-star/",
      },
      { label: "NASA Science: Skywatching FAQ", url: "https://science.nasa.gov/skywatching/faq/" },
    ],
    relatedIds: ["orion", "betelgeuse", "polaris"],
    sky: { kind: "fixed", raDeg: 101.287, decDeg: -16.716, magnitude: -1.46, renderAs: "star" },
    quiz: [
      {
        id: "sirius-q1",
        prompt: "Which is the brightest star in Earth's night sky?",
        options: ["Polaris", "Betelgeuse", "Sirius", "Vega"],
        correctIndex: 2,
        explanation: "At apparent magnitude -1.46, Sirius shines brighter than any other star in our night sky.",
        difficulty: "easy",
      },
      {
        id: "sirius-q2",
        prompt: "What type of star is Sirius B?",
        options: ["A red supergiant", "A white dwarf", "A blue supergiant", "A brown dwarf"],
        correctIndex: 1,
        explanation: "Sirius B is a white dwarf about the size of Earth but nearly as massive as the Sun.",
        difficulty: "easy",
      },
      {
        id: "sirius-q3",
        prompt: "In which constellation does Sirius lie?",
        options: ["Canis Major", "Orion", "Ursa Minor", "Taurus"],
        correctIndex: 0,
        explanation: "Sirius is the brightest star in Canis Major, the Great Dog.",
        difficulty: "easy",
      },
      {
        id: "sirius-q4",
        prompt: "How can you locate Sirius using Orion?",
        options: [
          "It is the red star at Orion's shoulder",
          "It is the middle star of Orion's belt",
          "Look directly opposite Orion across the sky",
          "Follow Orion's belt down and to the left (southeast)",
        ],
        correctIndex: 3,
        explanation: "The line of Orion's three belt stars points toward Sirius in Canis Major.",
        difficulty: "medium",
      },
      {
        id: "sirius-q5",
        prompt: "Which ancient civilization linked Sirius's dawn reappearance to the annual flooding of the Nile?",
        options: ["Ancient Greeks", "Ancient Romans", "Ancient Egyptians", "Ancient Persians"],
        correctIndex: 2,
        explanation: "Ancient Egyptians called the star Sothis and connected its heliacal rising with the Nile flood.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "betelgeuse",
    name: "Betelgeuse",
    category: "stars",
    requiredLevel: 5,
    sortOrder: 10,
    kind: "star",
    tagline: "A huge, unsteady red supergiant marking the shoulder of Orion.",
    description:
      "Betelgeuse is a red supergiant in the constellation Orion and one of the largest stars visible to the naked eye. It is hundreds of times wider than the Sun and cool by stellar standards, which gives it its distinctive orange-red color. It is a semiregular variable: its brightness changes gradually over roughly 400 days and on longer cycles of several years, normally ranging between magnitude 0.0 and 1.6.\n\nIn late 2019 and early 2020, Betelgeuse dimmed dramatically in an event now called the Great Dimming. Observations showed that a cloud of dust, produced by material ejected from the star, partly blocked its light. Betelgeuse is a massive star near the end of its life and will eventually explode as a supernova.",
    distanceText:
      "Roughly 550-700 light-years away. NASA sources have cited about 640-700 light-years, while other studies give closer to 550.",
    magnitude: 0.42,
    magnitudeNote:
      "Semiregular variable star: typical magnitude about 0.42, but it varies roughly between 0.0 and 1.6.",
    constellation: "Orion",
    bestViewing:
      "On winter evenings in the Northern Hemisphere, when Orion rides high. Betelgeuse is visible from most of Earth during its season and appears as the orange-red star above and to the left of the belt.",
    observationTips:
      "Compare Betelgeuse's orange-red color with blue-white Rigel on the opposite side of Orion. Check its brightness from night to night; its changes are gradual over months or years. No telescope is needed to see its colour.",
    history: "The name Betelgeuse derives from Arabic yad al-jawza', 'the hand of the giant,' referring to Orion.",
    image: {
      src: "/images/catalog/betelgeuse.jpg",
      alt: "Betelgeuse as a glowing orange-red supergiant with a mottled surface",
    },
    sources: [
      {
        label: "NASA Science: What Is Betelgeuse?",
        url: "https://science.nasa.gov/universe/what-is-betelgeuse-inside-the-strange-volatile-star/",
      },
      {
        label: "NASA Science: Meet the Workaholic Star Betelgeuse",
        url: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/meet-the-workaholic-star-betelgeuse/",
      },
      {
        label: "NASA Science: Betelgeuse and the Crab Nebula",
        url: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/betelgeuse-and-the-crab-nebula/",
      },
    ],
    relatedIds: ["orion", "sirius", "orion-nebula"],
    sky: { kind: "fixed", raDeg: 88.793, decDeg: 7.407, magnitude: 0.42, renderAs: "star" },
    quiz: [
      {
        id: "betelgeuse-q1",
        prompt: "What type of star is Betelgeuse?",
        options: ["Red supergiant", "White dwarf", "Yellow main-sequence star", "Blue supergiant"],
        correctIndex: 0,
        explanation: "Betelgeuse is a red supergiant, hundreds of times wider than the Sun.",
        difficulty: "easy",
      },
      {
        id: "betelgeuse-q2",
        prompt: "What colour does Betelgeuse appear to the naked eye?",
        options: ["Blue-white", "Yellow", "Orange-red", "Green"],
        correctIndex: 2,
        explanation: "Its cool outer layers make Betelgeuse stand out as a distinctly orange-red star.",
        difficulty: "easy",
      },
      {
        id: "betelgeuse-q3",
        prompt: "In which constellation is Betelgeuse?",
        options: ["Canis Major", "Orion", "Taurus", "Scorpius"],
        correctIndex: 1,
        explanation: "Betelgeuse marks the shoulder of Orion, the Hunter.",
        difficulty: "easy",
      },
      {
        id: "betelgeuse-q4",
        prompt: "What is a good naked-eye activity when observing Betelgeuse?",
        options: [
          "Look for its visible rings",
          "Measure its parallax with a small telescope",
          "Watch it move across the sky in a few minutes",
          "Compare its orange-red colour and brightness with Rigel across Orion",
        ],
        correctIndex: 3,
        explanation:
          "Betelgeuse and Rigel have contrasting colours, and Betelgeuse's brightness changes gradually over time.",
        difficulty: "medium",
      },
      {
        id: "betelgeuse-q5",
        prompt: "The Arabic root of the name Betelgeuse refers to what?",
        options: ["The scorching one", "The bear's tail", "The hand of the giant", "The queen's chair"],
        correctIndex: 2,
        explanation: "Yad al-jawza' means 'the hand of the giant,' referring to Orion's shoulder.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "polaris",
    name: "Polaris",
    category: "stars",
    requiredLevel: 6,
    sortOrder: 12,
    kind: "star",
    tagline: "The North Star, a pulsating supergiant almost directly above Earth's north pole.",
    description:
      "Polaris, the North Star, is a yellow supergiant in the constellation Ursa Minor and the brightest star in that constellation. It lies about 430 light-years away and sits less than one degree from the north celestial pole. That alignment makes it a fixed anchor for northern observers while the other stars wheel around it. Its altitude above the northern horizon is roughly equal to your latitude.\n\nPolaris is not one star but a triple system. The primary is a Cepheid variable that pulsates every 3.97 days, and it has two smaller companions. Earth's axis slowly precesses over about 26,000 years, so Polaris will not always be the pole star: Thuban held that role about 5,000 years ago, and Vega will come close in roughly 13,000 years.",
    distanceText: "About 430 light-years from Earth, according to NASA.",
    magnitude: 1.98,
    magnitudeNote: "Typical apparent magnitude of the Polaris Cepheid; its brightness varies only slightly.",
    constellation: "Ursa Minor",
    bestViewing:
      "Any clear night from the Northern Hemisphere, where it is circumpolar from most latitudes. It is highest in the evening sky during spring and summer but never sets for northern observers.",
    observationTips:
      "Find the Big Dipper and extend the line from Merak through Dubhe about five times that distance to Polaris. Its altitude above the northern horizon roughly equals your latitude. Do not expect a brilliant star: Polaris is only about magnitude 2.",
    history:
      "Polaris has guided northern travellers for centuries. William Herschel detected the faint companion Polaris B in 1780, and the Hubble Space Telescope imaged the close companion Polaris Ab in 2006.",
    image: {
      src: "/images/catalog/polaris.jpg",
      alt: "Polaris shining as a bright yellowish star near the top of the frame with star trails around it",
    },
    sources: [
      {
        label: "NASA Science: There's More to the North Star Than Meets the Eye",
        url: "https://science.nasa.gov/missions/hubble/theres-more-to-the-north-star-than-meets-the-eye/",
      },
      {
        label: "NASA Science: What Is the North Star and How Do You Find It?",
        url: "https://science.nasa.gov/solar-system/skywatching/what-is-the-north-star-and-how-do-you-find-it/",
      },
      { label: "NASA Science: Skywatching FAQ", url: "https://science.nasa.gov/skywatching/faq/" },
    ],
    relatedIds: ["ursa-major", "sirius", "betelgeuse"],
    sky: { kind: "fixed", raDeg: 37.955, decDeg: 89.264, magnitude: 1.98, renderAs: "star" },
    quiz: [
      {
        id: "polaris-q1",
        prompt: "Polaris is the brightest star in which constellation?",
        options: ["Ursa Major", "Ursa Minor", "Cassiopeia", "Draco"],
        correctIndex: 1,
        explanation: "Polaris, the North Star, is the brightest star in Ursa Minor, the Little Bear.",
        difficulty: "easy",
      },
      {
        id: "polaris-q2",
        prompt: "Why does Polaris appear nearly fixed in the northern sky?",
        options: [
          "It lies at the centre of the Milky Way",
          "It is the closest star to Earth",
          "It sits close to the north celestial pole",
          "It orbits Earth once a day",
        ],
        correctIndex: 2,
        explanation:
          "Polaris is less than one degree from the north celestial pole, the point Earth's axis points toward.",
        difficulty: "easy",
      },
      {
        id: "polaris-q3",
        prompt: "What is a useful rule for finding Polaris?",
        options: [
          "Use the pointer stars Merak and Dubhe in the Big Dipper",
          "Follow Orion's belt eastward",
          "Look for the brightest red star in the winter sky",
          "Find the middle star of Cassiopeia's W",
        ],
        correctIndex: 0,
        explanation: "A line from Merak through Dubhe, extended about five times their separation, points to Polaris.",
        difficulty: "easy",
      },
      {
        id: "polaris-q4",
        prompt: "If you are at latitude 45°N, roughly how high above the northern horizon will Polaris appear?",
        options: ["10°", "23.5°", "45°", "90°"],
        correctIndex: 2,
        explanation:
          "The altitude of Polaris above the northern horizon is approximately equal to the observer's latitude.",
        difficulty: "medium",
      },
      {
        id: "polaris-q5",
        prompt: "What did William Herschel notice about Polaris in 1780?",
        options: [
          "A disk of rings around it",
          "A powerful radio signal",
          "Its 3.97-day pulsation",
          "A faint companion star, Polaris B",
        ],
        correctIndex: 3,
        explanation:
          "Herschel detected Polaris B, the faint companion of the primary star; Polaris Ab was imaged by Hubble in 2006.",
        difficulty: "medium",
      },
    ],
  },
];
