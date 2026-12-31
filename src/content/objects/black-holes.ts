import type { CatalogObject } from "@/features/catalog/types";

export const blackHoleObjects: CatalogObject[] = [
  {
    id: "sagittarius-a-star",
    name: "Sagittarius A*",
    category: "black-holes",
    requiredLevel: 12,
    sortOrder: 24,
    kind: "black-hole",
    tagline: "The supermassive black hole at the heart of the Milky Way, imaged in radio waves in 2022.",
    description:
      "Sagittarius A* is the supermassive black hole at the centre of the Milky Way, about 26,000-27,000 light-years away in the direction of the constellation Sagittarius. It contains roughly 4 million times the mass of the Sun; the Event Horizon Telescope's 2022 results estimated about 4.3 million solar masses. Its gravity controls the orbits of stars and gas at the galactic centre, and tracking those stellar orbits provided strong evidence that it is a black hole.\n\nOn 12 May 2022, the Event Horizon Telescope collaboration released the first image of Sagittarius A*, built from radio observations at a wavelength of 1.3 millimetres. The image shows a glowing ring of gas surrounding a dark central shadow, not visible light. The black hole itself emits no detectable light, and thick dust clouds hide the galactic centre from optical telescopes, so it cannot be seen with an ordinary telescope.",
    distanceText: "About 26,000-27,000 light-years away, toward the constellation Sagittarius.",
    magnitude: null,
    magnitudeNote:
      "Not visually observable; detected through its gravitational effects and imaged in radio waves by the Event Horizon Telescope, not in visible light.",
    constellation: "Sagittarius",
    bestViewing:
      "Cannot be seen with any optical telescope. The surrounding constellation Sagittarius is best placed on summer evenings in the Northern Hemisphere (June-August), when the galactic centre rides low in the south.",
    observationTips:
      "No telescope or binoculars can show Sagittarius A* directly; dust blocks visible light from the galactic centre. On a summer night, look toward that region of Sagittarius and remember that the Event Horizon Telescope image is a false-colour radio map, not a visible-light photograph.",
    history:
      "The 2020 Nobel Prize in Physics honoured Roger Penrose, Reinhard Genzel and Andrea Ghez; Genzel's and Ghez's teams tracked stars orbiting the Milky Way's centre. In 2022 the Event Horizon Telescope released the first image of Sagittarius A*.",
    image: {
      src: "/images/catalog/sagittarius-a-star.jpg",
      alt: "The Event Horizon Telescope's false-colour image of Sagittarius A*, a glowing orange ring around a dark central shadow",
    },
    sources: [
      { label: "NASA Science: Black Holes", url: "https://science.nasa.gov/universe/black-holes/" },
      {
        label: "NASA Science: Black Hole Image Makes History",
        url: "https://science.nasa.gov/universe/black-holes/black-hole-image-makes-history-nasa-telescopes-coordinated-observations/",
      },
      {
        label: "NASA Science: APOD — The Milky Way's Black Hole",
        url: "https://science.nasa.gov/image-article/apod-2022-may-13-the-milky-ways-black-hole/",
      },
      { label: "Event Horizon Telescope", url: "https://eventhorizontelescope.org/" },
    ],
    relatedIds: ["m87-black-hole", "scorpius", "lagoon-nebula"],
    sky: { kind: "fixed", raDeg: 266.417, decDeg: -29.008, magnitude: 5.0, renderAs: "marker" },
    quiz: [
      {
        id: "sagittarius-a-star-q1",
        prompt: "What is Sagittarius A*?",
        options: [
          "A star in the constellation Sagittarius",
          "The supermassive black hole at the centre of the Milky Way",
          "A globular cluster in the galactic halo",
          "A supernova remnant in Sagittarius",
        ],
        correctIndex: 1,
        explanation:
          "Sagittarius A* is the supermassive black hole at the centre of our galaxy, about 26,000-27,000 light-years away.",
        difficulty: "easy",
      },
      {
        id: "sagittarius-a-star-q2",
        prompt: "About how massive is Sagittarius A*?",
        options: [
          "About 4 million times the Sun's mass",
          "About 4,000 times the Sun's mass",
          "About 6.5 billion times the Sun's mass",
          "About the same mass as the Sun",
        ],
        correctIndex: 0,
        explanation:
          "Sagittarius A* contains roughly 4 million solar masses; the Event Horizon Telescope's 2022 estimate was about 4.3 million.",
        difficulty: "easy",
      },
      {
        id: "sagittarius-a-star-q3",
        prompt: "Why can't Sagittarius A* be seen with an optical telescope?",
        options: [
          "It is too far away but otherwise shines as a bright disk",
          "Earth's atmosphere blocks all starlight from that direction",
          "It emits no detectable light, and dust hides the galactic centre",
          "It is hidden behind the Moon",
        ],
        correctIndex: 2,
        explanation:
          "A black hole itself emits no detectable light, and thick dust clouds obscure the galactic centre from visible-light telescopes.",
        difficulty: "easy",
      },
      {
        id: "sagittarius-a-star-q4",
        prompt: "What do astronomers' images of Sagittarius A* actually show?",
        options: [
          "A visible-light photograph of the black hole's surface",
          "A map of stars orbiting outside the Milky Way",
          "An X-ray image of a solid black sphere",
          "A false-colour radio image of glowing gas around a dark shadow",
        ],
        correctIndex: 3,
        explanation:
          "The Event Horizon Telescope image is a false-colour radio map showing a ring of glowing gas surrounding the black hole's shadow.",
        difficulty: "medium",
      },
      {
        id: "sagittarius-a-star-q5",
        prompt: "When did the Event Horizon Telescope release the first image of Sagittarius A*?",
        options: ["April 2019", "June 2013", "May 2022", "October 2008"],
        correctIndex: 2,
        explanation:
          "The first image of Sagittarius A* was released on 12 May 2022, three years after the first black hole image of M87*.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "m87-black-hole",
    name: "M87*",
    category: "black-holes",
    requiredLevel: 12,
    sortOrder: 25,
    kind: "black-hole",
    tagline: "The first black hole ever imaged, a 6.5-billion-solar-mass giant in the galaxy M87.",
    description:
      "M87* (read 'M87 star') is the supermassive black hole at the centre of Messier 87, a giant elliptical galaxy about 55 million light-years away in the constellation Virgo. It contains about 6.5 billion times the mass of the Sun and is one of the most massive black holes known. M87 also launches a powerful jet of charged particles that stretches thousands of light-years into space and is seen across many wavelengths.\n\nOn 10 April 2019, the Event Horizon Telescope collaboration released the first-ever image of a black hole, showing M87* as a bright ring surrounding a dark shadow. The image was produced from radio observations at 1.3 millimetres by linking telescopes around the world into a virtual Earth-sized instrument. The glow comes from hot gas orbiting the black hole; the dark centre is the shadow, not a photograph of the event horizon itself.",
    distanceText: "About 55 million light-years away, in the giant elliptical galaxy Messier 87 (M87) in Virgo.",
    magnitude: null,
    magnitudeNote:
      "Not visually observable; M87* was imaged in radio waves by the Event Horizon Telescope, and its shadow cannot be seen in visible light.",
    constellation: "Virgo",
    bestViewing:
      "M87* itself cannot be seen with any telescope. The host galaxy M87 is a faint elliptical smudge in Virgo, best placed on spring evenings in the Northern Hemisphere, but the black hole image came from radio interferometry rather than visual observing.",
    observationTips:
      "No backyard telescope can show M87* directly. A large amateur telescope under dark Virgo skies can show M87 itself as a small, bright oval, but the black hole shadow requires a radio telescope network. The famous image is a false-colour radio reconstruction, not a visible-light view.",
    history:
      "The Event Horizon Telescope's first image of M87* was released on 10 April 2019, based on radio observations made in April 2017 with eight telescopes around the world.",
    image: {
      src: "/images/catalog/m87-black-hole.jpg",
      alt: "The Event Horizon Telescope's false-colour image of M87*, a bright orange ring around a dark shadow",
    },
    sources: [
      {
        label: "NASA Science: First Image of a Black Hole",
        url: "https://science.nasa.gov/resource/first-image-of-a-black-hole/",
      },
      {
        label: "NASA Science: Black Hole Image Makes History",
        url: "https://science.nasa.gov/universe/black-holes/black-hole-image-makes-history-nasa-telescopes-coordinated-observations/",
      },
      { label: "NASA Science: Black Holes", url: "https://science.nasa.gov/universe/black-holes/" },
      { label: "Event Horizon Telescope", url: "https://eventhorizontelescope.org/" },
    ],
    relatedIds: ["sagittarius-a-star", "andromeda-galaxy", "hercules-cluster"],
    sky: { kind: "fixed", raDeg: 187.706, decDeg: 12.391, magnitude: 5.0, renderAs: "marker" },
    quiz: [
      {
        id: "m87-black-hole-q1",
        prompt: "What is M87*?",
        options: [
          "A supermassive black hole at the centre of a giant elliptical galaxy",
          "A star in the constellation Virgo",
          "A planetary nebula",
          "A cluster of young stars",
        ],
        correctIndex: 0,
        explanation:
          "M87* is the supermassive black hole at the centre of Messier 87, a giant elliptical galaxy in Virgo.",
        difficulty: "easy",
      },
      {
        id: "m87-black-hole-q2",
        prompt: "About how massive is M87*?",
        options: [
          "About 4 million times the Sun's mass",
          "About 6.5 billion times the Sun's mass",
          "About 6.5 million times the Sun's mass",
          "About one solar mass",
        ],
        correctIndex: 1,
        explanation:
          "M87* contains roughly 6.5 billion solar masses, making it one of the most massive black holes known.",
        difficulty: "easy",
      },
      {
        id: "m87-black-hole-q3",
        prompt: "When was the first image of M87* released?",
        options: ["12 May 2022", "14 September 2015", "24 August 2006", "10 April 2019"],
        correctIndex: 3,
        explanation:
          "The Event Horizon Telescope released the first-ever image of a black hole, M87*, on 10 April 2019.",
        difficulty: "easy",
      },
      {
        id: "m87-black-hole-q4",
        prompt: "How was the first image of M87* produced?",
        options: [
          "With a single optical telescope in space",
          "By photographing the black hole in visible light from a mountaintop",
          "By linking radio telescopes around the world into an Earth-sized virtual instrument",
          "By measuring the orbit of a planet around the black hole",
        ],
        correctIndex: 2,
        explanation:
          "The Event Horizon Telescope combined radio observations from sites around the globe to create the image at 1.3 millimetres.",
        difficulty: "medium",
      },
      {
        id: "m87-black-hole-q5",
        prompt: "What does the bright ring in the M87* image represent?",
        options: [
          "The solid surface of the black hole",
          "Hot gas orbiting the black hole, surrounding its shadow",
          "A ring of stars orbiting the galaxy",
          "A reflection from Earth's atmosphere",
        ],
        correctIndex: 1,
        explanation:
          "The glow is radio emission from hot gas near the black hole; the dark centre is its shadow, not the event horizon itself.",
        difficulty: "medium",
      },
    ],
  },
];
