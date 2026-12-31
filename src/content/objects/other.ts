import type { CatalogObject } from "@/features/catalog/types";

export const otherObjects: CatalogObject[] = [
  {
    id: "moon",
    name: "The Moon",
    category: "other",
    requiredLevel: 1,
    sortOrder: 1,
    kind: "moon",
    tagline: "Earth's only natural satellite, lighting our nights and driving the tides.",
    description:
      "The Moon is Earth's only natural satellite and the most familiar object in the night sky. It orbits at an average distance of about 384,400 km — roughly 30 Earth diameters — and completes one circuit in 27.3 days. The same gravitational pull that keeps it in orbit also raises tides in Earth's oceans. Because the Moon is tidally locked, it keeps the same face turned toward Earth.\n\nThe Moon shines by reflecting sunlight, so its shape appears to change through a cycle of phases every 29.5 days, from new Moon to full Moon and back. Its surface is scarred by impact craters and covered in dark volcanic plains called maria. It has almost no atmosphere, and temperatures swing from about 127°C in sunlight to -173°C at night.",
    distanceText:
      "About 384,400 km on average (238,855 miles). Its elliptical orbit ranges from roughly 356,500 km at perigee to 406,700 km at apogee.",
    magnitude: -12.74,
    magnitudeNote: "Apparent magnitude at full Moon; the Moon becomes much dimmer at other phases.",
    constellation: "Zodiac (near ecliptic)",
    bestViewing:
      "Any clear night. Around first quarter or last quarter, shadows along the terminator reveal craters and mountain ranges; a full Moon is brightest but shows flatter surface detail.",
    observationTips:
      "The Moon is safe to view with the naked eye, binoculars or any telescope. Use low magnification or a moon filter for a full Moon, and look along the terminator near quarter phase for the sharpest relief.",
    history:
      "Galileo's telescopic observations in 1609-1610 revealed lunar mountains and craters. In July 1969, Apollo 11 astronauts Neil Armstrong and Buzz Aldrin became the first humans to walk on the Moon.",
    image: {
      src: "/images/catalog/moon.jpg",
      alt: "The Moon's cratered surface and dark maria seen against black space",
    },
    sources: [
      { label: "NASA Science: The Moon", url: "https://science.nasa.gov/moon/" },
      { label: "NASA Science: Moon Facts", url: "https://science.nasa.gov/moon/facts/" },
      { label: "NASA Science: Moon Phases", url: "https://science.nasa.gov/moon/moon-phases/" },
      { label: "NASA Science: Lunar Exploration", url: "https://science.nasa.gov/moon/exploration/" },
    ],
    relatedIds: ["sun", "jupiter", "mars"],
    sky: { kind: "solar", body: "Moon" },
    quiz: [
      {
        id: "moon-q1",
        prompt: "What causes the Moon's phases?",
        options: [
          "Earth's shadow falling on the Moon",
          "The changing angle at which we see its sunlit half",
          "Clouds in Earth's atmosphere",
          "The Moon's own light dimming and brightening",
        ],
        correctIndex: 1,
        explanation:
          "The Sun always lights half of the Moon; we see different portions of that lit half as the Moon orbits Earth.",
        difficulty: "easy",
      },
      {
        id: "moon-q2",
        prompt: "Why does the Moon always show roughly the same face to Earth?",
        options: [
          "It is tidally locked, rotating once per orbit",
          "It does not rotate at all",
          "Earth's magnetic field holds it in place",
          "It orbits Earth only once a month without spinning",
        ],
        correctIndex: 0,
        explanation:
          "The Moon's rotation period matches its orbital period, so the same side stays pointed toward Earth.",
        difficulty: "easy",
      },
      {
        id: "moon-q3",
        prompt: "Roughly how long does it take the Moon to complete a full cycle of phases?",
        options: ["24 hours", "7 days", "29.5 days", "27.3 days"],
        correctIndex: 2,
        explanation:
          "A complete cycle from new Moon to new Moon takes about 29.5 days, slightly longer than the Moon's 27.3-day orbit.",
        difficulty: "easy",
      },
      {
        id: "moon-q4",
        prompt:
          "At which phase do shadows along the lunar terminator best reveal craters and mountains in a telescope?",
        options: ["Full Moon", "New Moon", "During a lunar eclipse", "First or last quarter"],
        correctIndex: 3,
        explanation:
          "Near quarter phase the Sun shines at a low angle across the surface, casting long shadows that make relief stand out.",
        difficulty: "medium",
      },
      {
        id: "moon-q5",
        prompt: "Who were the first humans to walk on the Moon?",
        options: [
          "Neil Armstrong and Buzz Aldrin",
          "Yuri Gagarin and Alan Shepard",
          "John Glenn and Scott Carpenter",
          "Gene Cernan and Harrison Schmitt",
        ],
        correctIndex: 0,
        explanation: "Neil Armstrong and Buzz Aldrin landed the Apollo 11 lunar module on the Moon in July 1969.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "sun",
    name: "The Sun",
    category: "other",
    requiredLevel: 11,
    sortOrder: 23,
    kind: "sun",
    tagline: "The star at the heart of our Solar System, a glowing sphere of plasma that sustains life.",
    description:
      "The Sun is a middle-aged, medium-sized star — a G-type main-sequence star — that contains more than 99% of the Solar System's mass. It is about 4.6 billion years old, roughly 109 Earths wide and about 333,000 times as massive as Earth. In its core, temperatures near 15 million °C drive nuclear fusion, turning hydrogen into helium and releasing the energy that reaches Earth as sunlight.\n\nThe visible surface, or photosphere, is about 5,500°C, while the wispy outer corona is heated to millions of degrees. The Sun's magnetic activity rises and falls over an approximately 11-year cycle, producing sunspots, flares and coronal mass ejections. That activity shapes space weather and can disrupt satellites and power grids on Earth.",
    distanceText:
      "About 150 million km (1 AU) from Earth on average; Earth's elliptical orbit changes the distance by about 1.7% either side of that mean.",
    magnitude: -26.74,
    magnitudeNote:
      "Apparent magnitude as seen from Earth; the Sun is far too bright to view safely without certified solar filters.",
    constellation: "Zodiac (ecliptic)",
    bestViewing:
      "Any clear day, but only with certified solar protection. The Sun's path across the sky follows the ecliptic, passing through the zodiac constellations over the year.",
    observationTips:
      "Never look directly at the Sun without certified solar filters: use ISO 12312-2 eclipse glasses for your eyes, or a certified full-aperture front filter on telescopes and binoculars. Never use eyepiece solar filters, never use eclipse glasses with a telescope or binoculars, and never rely on ordinary sunglasses. A pinhole projector gives a safe indirect view.",
    history:
      "In 1543 Nicolaus Copernicus published a model placing the Sun, not Earth, at the center of the planetary system. Early telescopic observers later tracked sunspots across its surface.",
    image: {
      src: "/images/catalog/sun.jpg",
      alt: "The Sun glowing bright orange and yellow with surface activity and a fiery corona",
    },
    sources: [
      { label: "NASA Science: The Sun", url: "https://science.nasa.gov/sun/" },
      { label: "NASA Science: Sun Facts", url: "https://science.nasa.gov/sun/facts/" },
      { label: "NASA Science: Eclipse Safety", url: "https://science.nasa.gov/eclipses/safety/" },
      { label: "NASA Science: Solar Dynamics Observatory", url: "https://science.nasa.gov/mission/sdo/" },
    ],
    relatedIds: ["moon", "jupiter", "saturn"],
    sky: { kind: "solar", body: "Sun" },
    quiz: [
      {
        id: "sun-q1",
        prompt: "What is the Sun's outer atmosphere, which is much hotter than its visible surface, called?",
        options: ["Photosphere", "Chromosphere", "Corona", "Core"],
        correctIndex: 2,
        explanation:
          "The corona is the Sun's wispy outer atmosphere, heated to millions of degrees, far hotter than the 5,500°C photosphere.",
        difficulty: "easy",
      },
      {
        id: "sun-q2",
        prompt: "What process in the Sun's core produces its energy?",
        options: [
          "Nuclear fusion of hydrogen into helium",
          "Burning of coal and gas",
          "Chemical reactions with oxygen",
          "Friction from spinning",
        ],
        correctIndex: 0,
        explanation: "At core temperatures near 15 million °C, hydrogen nuclei fuse into helium and release energy.",
        difficulty: "easy",
      },
      {
        id: "sun-q3",
        prompt: "Approximately how long is the Sun's magnetic activity cycle?",
        options: ["1 year", "11 years", "88 days", "4.6 billion years"],
        correctIndex: 1,
        explanation: "Sunspots, flares and other activity rise and fall over a cycle of about 11 years.",
        difficulty: "easy",
      },
      {
        id: "sun-q4",
        prompt: "Which method is safe for looking at the Sun?",
        options: [
          "Ordinary dark sunglasses",
          "An unfiltered telescope with a dark cloth over your head",
          "Staring briefly after sunrise",
          "ISO 12312-2 eclipse glasses for direct viewing, or a pinhole projector",
        ],
        correctIndex: 3,
        explanation:
          "Certified ISO 12312-2 eclipse glasses protect your eyes for direct viewing, and a pinhole projector gives a safe indirect image.",
        difficulty: "medium",
      },
      {
        id: "sun-q5",
        prompt: "Whose 1543 model placed the Sun at the center of the planetary system?",
        options: ["Nicolaus Copernicus", "Ptolemy", "Tycho Brahe", "Johannes Kepler"],
        correctIndex: 0,
        explanation: "Copernicus published his Sun-centered model in 1543, challenging the older Earth-centered view.",
        difficulty: "medium",
      },
    ],
  },
];
