import type { CatalogObject } from "@/features/catalog/types";

export const planetObjects: CatalogObject[] = [
  {
    id: "jupiter",
    name: "Jupiter",
    category: "planets",
    requiredLevel: 1,
    sortOrder: 2,
    kind: "planet",
    tagline: "The Solar System's largest planet, a banded gas giant with a storm wider than Earth.",
    description:
      "Jupiter is the largest planet in the Solar System, with a radius of about 69,911 km — roughly 11 times Earth's — and an average distance from the Sun of 778 million km (5.2 AU). It rotates in just under 10 hours, flattening its poles, and takes about 12 Earth years to complete one orbit. Its banded clouds are shaped by powerful jet streams, and the Great Red Spot is a storm wider than Earth.\n\nJupiter is a gas giant made mostly of hydrogen and helium, with a deep, dense interior and a magnetic field far stronger than Earth's. It hosts a large family of moons, including the four large satellites Galileo spotted in 1610. In binoculars it is a bright disk; a small telescope reveals dark cloud belts and the changing positions of the Galilean moons.",
    distanceText:
      "About 778 million km (5.2 AU) from the Sun on average; its distance from Earth varies with both orbits.",
    magnitude: null,
    magnitudeNote:
      "Brightness changes with distance and opposition geometry; the sky explorer computes it for the selected date. At opposition Jupiter can shine near magnitude -2.9.",
    constellation: "Zodiac (varies)",
    bestViewing:
      "Around opposition, when Earth passes between Jupiter and the Sun (roughly once a year). Jupiter then shines all night and is at its brightest.",
    observationTips:
      "Look for a steady, brilliant cream-colored 'star' that outshines nearby stars. Binoculars show up to four Galilean moons as tiny points; a small telescope at 50-100x reveals two main cloud belts.",
    history:
      "Galileo Galilei's 1610 observations showed four moons circling Jupiter, evidence that not everything revolved around Earth.",
    image: {
      src: "/images/catalog/jupiter.jpg",
      alt: "Jupiter's banded clouds and Great Red Spot against the black of space",
    },
    sources: [
      { label: "NASA Science: Jupiter", url: "https://science.nasa.gov/jupiter/" },
      { label: "NASA Science: Jupiter Facts", url: "https://science.nasa.gov/jupiter/jupiter-facts/" },
      { label: "NASA Science: Juno Mission", url: "https://science.nasa.gov/mission/juno/" },
      {
        label: "NASA NSSDC: Jupiter Fact Sheet",
        url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html",
      },
    ],
    relatedIds: ["saturn", "mars", "moon"],
    sky: { kind: "solar", body: "Jupiter" },
    quiz: [
      {
        id: "jupiter-q1",
        prompt: "Which is the largest planet in the Solar System?",
        options: ["Saturn", "Jupiter", "Neptune", "Earth"],
        correctIndex: 1,
        explanation: "Jupiter's radius of about 69,911 km makes it roughly 11 times wider than Earth.",
        difficulty: "easy",
      },
      {
        id: "jupiter-q2",
        prompt: "How long does Jupiter take to rotate once on its axis?",
        options: ["About 10 hours", "About 24 hours", "About 10 Earth days", "About 12 Earth years"],
        correctIndex: 0,
        explanation: "Jupiter spins in just under 10 hours, the fastest rotation of any planet in the Solar System.",
        difficulty: "easy",
      },
      {
        id: "jupiter-q3",
        prompt: "What is the Great Red Spot?",
        options: ["A gap between cloud belts", "A large moon", "A storm wider than Earth", "An icy polar cap"],
        correctIndex: 2,
        explanation: "The Great Red Spot is a long-lived storm in Jupiter's atmosphere that is larger than Earth.",
        difficulty: "easy",
      },
      {
        id: "jupiter-q4",
        prompt:
          "You see up to four tiny points of light in a line around Jupiter through binoculars. What are they most likely?",
        options: ["Distant background stars", "Jupiter's cloud belts", "Jupiter's rings", "Four of Jupiter's moons"],
        correctIndex: 3,
        explanation: "The four bright points are the Galilean moons, which change position from night to night.",
        difficulty: "medium",
      },
      {
        id: "jupiter-q5",
        prompt: "Which astronomer reported four moons orbiting Jupiter in 1610?",
        options: ["Tycho Brahe", "Galileo Galilei", "Edmond Halley", "William Herschel"],
        correctIndex: 1,
        explanation: "Galileo's observations of the four large moons challenged the idea that all objects orbit Earth.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "saturn",
    name: "Saturn",
    category: "planets",
    requiredLevel: 2,
    sortOrder: 4,
    kind: "planet",
    tagline: "A gas giant famous for its bright, icy rings and dozens of moons.",
    description:
      "Saturn is the sixth planet from the Sun and the second-largest, with an equatorial diameter of about 120,500 km — roughly nine times Earth's. It orbits at a mean distance of about 1.4 billion km (9.5 AU) and takes 29.4 Earth years to circle the Sun, while its rapid rotation gives it a day of about 10.7 hours. Its most famous feature is a broad ring system made mostly of water ice, tilted about 27° to its orbit.\n\nSaturn is a gas giant with a hydrogen and helium interior, a density lower than water's, and dozens of known moons. Icy moons such as Titan and Enceladus are prime targets in the search for habitable environments. Through a small telescope, Saturn's rings are easy to see. In 2025 Earth crossed the ring plane, so the rings appeared nearly edge-on and almost vanished from view; they will remain narrow for a time.",
    distanceText:
      "About 1.4 billion km (9.5 AU) from the Sun on average; its distance from Earth varies as both planets orbit.",
    magnitude: null,
    magnitudeNote:
      "Brightness varies with orbital position and ring tilt; the sky explorer computes it for the selected date. At opposition Saturn is typically around magnitude 0.4-0.6.",
    constellation: "Zodiac (varies)",
    bestViewing:
      "Around opposition, when Earth passes between Saturn and the Sun each year. It then rises near sunset, stays up all night and appears at its brightest and largest.",
    observationTips:
      "Saturn looks like a steady, yellowish 'star' in a dark sky. Any telescope at 25x or more reveals the rings; 50-100x shows the dark gap called the Cassini Division and the moon Titan on a good night.",
    history:
      "Galileo's telescope showed Saturn with 'ears' in 1610; Christiaan Huygens correctly explained them as a ring in 1659, having discovered Titan in 1655.",
    image: {
      src: "/images/catalog/saturn.jpg",
      alt: "Saturn and its bright ring system seen against dark space",
    },
    sources: [
      { label: "NASA Science: Saturn", url: "https://science.nasa.gov/saturn/" },
      { label: "NASA Science: Saturn Facts", url: "https://science.nasa.gov/saturn/facts/" },
      { label: "NASA Science: Cassini Mission", url: "https://science.nasa.gov/mission/cassini/" },
      {
        label: "NASA NSSDC: Saturn Fact Sheet",
        url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html",
      },
    ],
    relatedIds: ["jupiter", "uranus", "neptune"],
    sky: { kind: "solar", body: "Saturn" },
    quiz: [
      {
        id: "saturn-q1",
        prompt: "Saturn's bright rings are made mostly of what?",
        options: ["Rocky boulders", "Liquid methane", "Water ice", "Dust and iron"],
        correctIndex: 2,
        explanation: "The rings consist mostly of water ice, ranging from tiny grains to large chunks.",
        difficulty: "easy",
      },
      {
        id: "saturn-q2",
        prompt: "About how long is a day on Saturn?",
        options: ["About 10.7 hours", "About 24.6 hours", "About 16 hours", "About 59 days"],
        correctIndex: 0,
        explanation: "Saturn rotates rapidly, completing one turn in about 10.7 hours.",
        difficulty: "easy",
      },
      {
        id: "saturn-q3",
        prompt: "Roughly how many Earth years does Saturn take to orbit the Sun?",
        options: ["About 84 Earth years", "About 12 Earth years", "About 165 Earth years", "About 29.4 Earth years"],
        correctIndex: 3,
        explanation: "Saturn's mean distance of about 9.5 AU gives it an orbital period of 29.4 Earth years.",
        difficulty: "easy",
      },
      {
        id: "saturn-q4",
        prompt: "Why did Saturn's rings nearly vanish from view in 2025?",
        options: [
          "They were hidden behind the Sun",
          "A large storm covered them",
          "They were viewed edge-on as Earth crossed the ring plane",
          "Saturn's moons blocked them",
        ],
        correctIndex: 2,
        explanation:
          "Earth passed through the plane of the thin rings, so they appeared nearly edge-on from our viewpoint.",
        difficulty: "medium",
      },
      {
        id: "saturn-q5",
        prompt: "Who correctly explained Saturn's 'ears' as a ring and discovered Titan?",
        options: ["Galileo Galilei", "Christiaan Huygens", "Giovanni Cassini", "William Herschel"],
        correctIndex: 1,
        explanation: "Huygens discovered Titan in 1655 and proposed in 1659 that Saturn's odd appendages were a ring.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "mars",
    name: "Mars",
    category: "planets",
    requiredLevel: 3,
    sortOrder: 6,
    kind: "planet",
    tagline: "The rusty-red desert world, home to the tallest volcano in the Solar System.",
    description:
      "Mars is the fourth planet from the Sun and has seasons more like Earth's than any other planet. Its radius is about 3,390 km, roughly half Earth's, and it orbits at an average distance of 228 million km (1.5 AU). A Martian day, or sol, lasts 24.6 hours, and its year is 687 Earth days. Its axis is tilted about 25°, so it has seasons much like Earth's.\n\nThe planet's reddish color comes from iron-rich minerals in its dust. Mars has a thin carbon-dioxide atmosphere, polar ice caps, ancient river valleys and the largest volcano in the Solar System, Olympus Mons. Its two small moons, Phobos and Deimos, are probably captured asteroids. Mars has been explored by orbiters, landers and rovers, including NASA's Perseverance rover.",
    distanceText:
      "About 228 million km (1.5 AU) from the Sun on average; closest approaches to Earth range from roughly 56 to 100 million km.",
    magnitude: null,
    magnitudeNote:
      "Brightness varies greatly with distance and opposition geometry; the sky explorer computes it for the selected date. At a favorable opposition Mars can briefly reach about magnitude -2.9.",
    constellation: "Zodiac (varies)",
    bestViewing:
      "Around opposition, which occurs about every 26 months, when Earth passes between Mars and the Sun. Mars then rises at sunset, stays up all night and shines brightest.",
    observationTips:
      "Mars is a steady orange-red point that does not twinkle like a star. At a good opposition, a telescope can show a bright polar cap and dark surface markings, though global dust storms sometimes hide them.",
    history:
      "The Romans named Mars for their god of war; ancient Egyptians called the planet 'Her Desher,' meaning 'the red one.'",
    image: {
      src: "/images/catalog/mars.jpg",
      alt: "The rusty-red disk of Mars showing dark surface markings and a polar cap",
    },
    sources: [
      { label: "NASA Science: Mars", url: "https://science.nasa.gov/mars/" },
      { label: "NASA Science: Mars Facts", url: "https://science.nasa.gov/mars/facts/" },
      {
        label: "NASA Science: Mars 2020 Perseverance Rover",
        url: "https://science.nasa.gov/mission/mars-2020-perseverance/",
      },
      {
        label: "NASA NSSDC: Mars Fact Sheet",
        url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html",
      },
    ],
    relatedIds: ["jupiter", "moon", "venus"],
    sky: { kind: "solar", body: "Mars" },
    quiz: [
      {
        id: "mars-q1",
        prompt: "What gives Mars its reddish color?",
        options: ["Iron-rich dust and rock", "Methane clouds", "Copper in its atmosphere", "Red-hot lava flows"],
        correctIndex: 0,
        explanation: "Iron-bearing minerals in the dust and rock have rusted over time, giving Mars its red hue.",
        difficulty: "easy",
      },
      {
        id: "mars-q2",
        prompt: "How long is a day on Mars?",
        options: ["88 Earth days", "24.6 hours", "59 Earth days", "687 Earth days"],
        correctIndex: 1,
        explanation: "A Martian solar day, called a sol, lasts about 24.6 hours, slightly longer than Earth's day.",
        difficulty: "easy",
      },
      {
        id: "mars-q3",
        prompt: "Which is the largest volcano in the Solar System?",
        options: ["Valles Marineris", "Hellas Planitia", "Olympus Mons", "Arsia Mons"],
        correctIndex: 2,
        explanation: "Olympus Mons on Mars is the largest volcano in the Solar System.",
        difficulty: "easy",
      },
      {
        id: "mars-q4",
        prompt: "About how often does Mars reach opposition, when Earth passes between Mars and the Sun?",
        options: ["Every month", "Every 2 years", "Every 15 years", "About every 26 months"],
        correctIndex: 3,
        explanation: "Mars oppositions occur roughly every 26 months because Earth laps Mars in its faster orbit.",
        difficulty: "medium",
      },
      {
        id: "mars-q5",
        prompt: "What did ancient Egyptians call Mars?",
        options: ["The Red Wanderer", "Her Desher, 'the red one'", "Sothis", "Georgium Sidus"],
        correctIndex: 1,
        explanation: "The ancient Egyptian name 'Her Desher' means 'the red one,' referring to the planet's color.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "venus",
    name: "Venus",
    category: "planets",
    requiredLevel: 4,
    sortOrder: 8,
    kind: "planet",
    tagline: "The hottest planet, wrapped in crushing air and sulfuric-acid clouds.",
    description:
      "Venus is the second planet from the Sun and the hottest world in the Solar System. Although Mercury is closer to the Sun, Venus's thick carbon-dioxide atmosphere traps heat in a runaway greenhouse effect, keeping its surface near 467°C (872°F). The surface pressure is about 92 times Earth's — equivalent to being almost a kilometre underwater — and clouds of sulfuric acid hide the surface from view.\n\nVenus is similar to Earth in size, but it rotates in the opposite direction, so slowly that its day is longer than its year. Its clouds race around the planet at about 360 km/h. Venus orbits closer to the Sun than Earth, so it never strays far from the Sun in our sky. It is the third-brightest object we see, after the Sun and the Moon.",
    distanceText:
      "About 108 million km (0.72 AU) from the Sun on average; from Earth its distance ranges from roughly 38 to 261 million km.",
    magnitude: null,
    magnitudeNote:
      "Brightness changes with distance and phase; the sky explorer computes it for the selected date. Venus is the brightest planet, reaching roughly magnitude -4.6 at its best.",
    constellation: "Zodiac (varies)",
    bestViewing:
      "Near greatest elongation, when Venus stands farthest from the Sun's glare. It appears low in the west after sunset or low in the east before sunrise, never in a fully dark sky.",
    observationTips:
      "Find a clear horizon and look at the right hour; Venus is a brilliant white point that does not twinkle. A telescope shows phases like the Moon, from a small full disk to a large thin crescent. Never sweep with binoculars toward the Sun.",
    history:
      "Venus is named after the Roman goddess of love and beauty, and ancient observers knew it as both the morning star and the evening star before recognizing it as one object.",
    image: {
      src: "/images/catalog/venus.jpg",
      alt: "Venus wrapped in smooth, pale cloud bands against dark space",
    },
    sources: [
      { label: "NASA Science: Venus", url: "https://science.nasa.gov/venus/" },
      { label: "NASA Science: Venus Facts", url: "https://science.nasa.gov/venus/venus-facts/" },
      { label: "NASA Science: Venus Exploration", url: "https://science.nasa.gov/venus/exploration/" },
      {
        label: "NASA NSSDC: Venus Fact Sheet",
        url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html",
      },
    ],
    relatedIds: ["mercury", "moon", "jupiter"],
    sky: { kind: "solar", body: "Venus" },
    quiz: [
      {
        id: "venus-q1",
        prompt: "Why is Venus hotter than Mercury even though it is farther from the Sun?",
        options: [
          "It has active volcanoes",
          "It has a bright cloud top",
          "Its carbon-dioxide atmosphere traps heat in a runaway greenhouse effect",
          "Its slow rotation heats the surface",
        ],
        correctIndex: 2,
        explanation: "Venus's thick carbon-dioxide atmosphere holds in heat, keeping the surface near 467°C (872°F).",
        difficulty: "easy",
      },
      {
        id: "venus-q2",
        prompt: "How does Venus's rotation compare with Earth's?",
        options: [
          "It spins in the same direction and faster",
          "It spins backward and very slowly",
          "It spins backward and very fast",
          "It does not rotate",
        ],
        correctIndex: 1,
        explanation:
          "Venus rotates in the opposite direction from Earth and so slowly that its day is longer than its year.",
        difficulty: "easy",
      },
      {
        id: "venus-q3",
        prompt: "Where does Venus appear in our sky?",
        options: [
          "Near the Sun in the morning or evening sky",
          "High overhead at midnight",
          "Opposite the Sun all night",
          "Only along the ecliptic at noon",
        ],
        correctIndex: 0,
        explanation:
          "Because Venus orbits closer to the Sun than Earth, it is never far from the Sun and appears after sunset or before sunrise.",
        difficulty: "easy",
      },
      {
        id: "venus-q4",
        prompt: "Through a telescope, what phases does Venus display?",
        options: ["Only gibbous", "Only full", "No visible phases", "A full range from full to thin crescent"],
        correctIndex: 3,
        explanation: "Like the Moon, Venus shows phases as the angle between the Sun, Venus and Earth changes.",
        difficulty: "medium",
      },
      {
        id: "venus-q5",
        prompt: "Venus is named after the Roman goddess of what?",
        options: ["War", "Love and beauty", "The sea", "The sky"],
        correctIndex: 1,
        explanation: "Venus shares its name with the Roman goddess of love and beauty.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "mercury",
    name: "Mercury",
    category: "planets",
    requiredLevel: 7,
    sortOrder: 14,
    kind: "planet",
    tagline: "The smallest planet, racing around the Sun with scorching days and freezing nights.",
    description:
      "Mercury is the smallest planet and the closest to the Sun, orbiting at an average distance of about 58 million km (0.4 AU). Its distance varies strongly, from about 0.31 to 0.47 AU. Mercury's radius is 2,440 km, its year is just 88 Earth days, and it turns on its axis every 59 days. Because it also moves quickly around the Sun, the time from one sunrise to the next lasts 176 Earth days.\n\nWith almost no atmosphere to hold heat, Mercury swings from about 430°C on the day side to about -180°C at night. Its cratered surface resembles the Moon, and water ice may survive inside permanently shadowed polar craters. NASA's MESSENGER spacecraft orbited Mercury from 2011 to 2015, mapping the entire planet.",
    distanceText:
      "About 58 million km (0.4 AU) from the Sun on average; from Earth it ranges from roughly 77 to 222 million km.",
    magnitude: null,
    magnitudeNote:
      "Brightness varies widely with orbital position; the sky explorer computes it for the selected date. Mercury brightens to roughly magnitude -2 at favored elongations but is always close to the Sun in the sky.",
    constellation: "Zodiac (varies)",
    bestViewing:
      "Near greatest elongation, when Mercury reaches its widest apparent separation from the Sun. Look very low in the west after sunset or low in the east before sunrise during one of these brief windows.",
    observationTips:
      "Choose a flat, unobstructed horizon and look about 30-45 minutes after sunset or before sunrise. Mercury looks like a modest pinkish 'star'; binoculars help you find it, but only use them after the Sun is safely below the horizon.",
    history:
      "Mercury takes its name from the Roman messenger god, reflecting how quickly the planet moves across the sky.",
    image: {
      src: "/images/catalog/mercury.jpg",
      alt: "The cratered, gray surface of Mercury illuminated by the Sun",
    },
    sources: [
      { label: "NASA Science: Mercury", url: "https://science.nasa.gov/mercury/" },
      { label: "NASA Science: Mercury Facts", url: "https://science.nasa.gov/mercury/facts/" },
      { label: "NASA Science: Mercury Exploration", url: "https://science.nasa.gov/mercury/exploration/" },
      {
        label: "NASA NSSDC: Mercury Fact Sheet",
        url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html",
      },
    ],
    relatedIds: ["venus", "mars", "moon"],
    sky: { kind: "solar", body: "Mercury" },
    quiz: [
      {
        id: "mercury-q1",
        prompt: "Which planet has the shortest year?",
        options: ["Mercury", "Venus", "Earth", "Mars"],
        correctIndex: 0,
        explanation: "Mercury circles the Sun in just 88 Earth days, the shortest orbital period of any planet.",
        difficulty: "easy",
      },
      {
        id: "mercury-q2",
        prompt: "Why does Mercury have such large temperature swings?",
        options: [
          "It is very far from the Sun",
          "Its surface is covered in ice",
          "Its days last only a few hours",
          "It has almost no atmosphere to hold heat",
        ],
        correctIndex: 3,
        explanation:
          "Without a substantial atmosphere, Mercury loses heat quickly at night and heats up sharply by day.",
        difficulty: "easy",
      },
      {
        id: "mercury-q3",
        prompt: "How long does one solar day, from sunrise to sunrise, last on Mercury?",
        options: ["88 Earth days", "59 Earth days", "176 Earth days", "24.6 hours"],
        correctIndex: 2,
        explanation:
          "Mercury's 59-day rotation and 88-day orbit combine to make a sunrise-to-sunrise day of 176 Earth days.",
        difficulty: "easy",
      },
      {
        id: "mercury-q4",
        prompt: "When is the best time to try to see Mercury?",
        options: [
          "At midnight, high overhead",
          "Near greatest elongation, low on the horizon after sunset or before sunrise",
          "Only during a lunar eclipse",
          "When it is on the opposite side of the Sun from Earth",
        ],
        correctIndex: 1,
        explanation: "Mercury stays close to the Sun, so it is best seen low in twilight around greatest elongation.",
        difficulty: "medium",
      },
      {
        id: "mercury-q5",
        prompt: "Mercury is named after the Roman god associated with what?",
        options: ["The sea", "War", "Messengers and speed", "The underworld"],
        correctIndex: 2,
        explanation: "The name comes from the swift Roman messenger god, fitting a planet that speeds around the Sun.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "neptune",
    name: "Neptune",
    category: "planets",
    requiredLevel: 8,
    sortOrder: 16,
    kind: "planet",
    tagline: "The distant blue ice giant, home to the fastest winds in the Solar System.",
    description:
      "Neptune is the eighth and most distant major planet, orbiting the Sun at an average distance of about 4.5 billion km (30 AU). It is an ice giant about four times Earth's width, with an equatorial diameter of 49,528 km. A day on Neptune lasts about 16 hours, and one orbit takes 165 Earth years; it completed its first full orbit since its discovery in 2011.\n\nNeptune's deep blue colour comes partly from methane in its hydrogen-helium atmosphere. It hosts the fastest winds measured on a planet, reaching supersonic speeds. Its largest moon, Triton, orbits backward and may be a captured Kuiper Belt object. Voyager 2 flew past in 1989, the only spacecraft to visit so far. Faint and distant, Neptune is the only major planet that cannot be seen with the naked eye.",
    distanceText:
      "About 4.5 billion km (30 AU) from the Sun on average; its distance from Earth changes as both planets orbit.",
    magnitude: null,
    magnitudeNote:
      "Brightness varies with orbital geometry; the sky explorer computes it for the selected date. Neptune generally shines near magnitude 7.8-8.0, below naked-eye visibility.",
    constellation: "Zodiac (varies)",
    bestViewing:
      "Around opposition each year, when Earth passes between Neptune and the Sun. It is then at its brightest, but still requires binoculars or a telescope and a dark sky.",
    observationTips:
      "Use a finder chart or planetarium app to identify Neptune among faint stars. At about 100x or more, it appears as a tiny blue-green disk rather than a point. Let your eyes adapt to darkness for at least 20 minutes and avoid moonlight.",
    history:
      "Neptune was the first planet found by mathematical prediction: Urbain Le Verrier's calculations guided Johann Gottfried Galle to it in 1846. Galileo had recorded it as a star in 1612-1613 without recognizing it.",
    image: {
      src: "/images/catalog/neptune.jpg",
      alt: "Neptune's deep blue disk with faint white cloud streaks against black space",
    },
    sources: [
      { label: "NASA Science: Neptune", url: "https://science.nasa.gov/neptune/" },
      { label: "NASA Science: Neptune Facts", url: "https://science.nasa.gov/neptune/neptune-facts/" },
      { label: "NASA Science: Voyager Mission", url: "https://science.nasa.gov/mission/voyager/" },
      {
        label: "NASA NSSDC: Neptune Fact Sheet",
        url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html",
      },
    ],
    relatedIds: ["uranus", "jupiter", "saturn"],
    sky: { kind: "solar", body: "Neptune" },
    quiz: [
      {
        id: "neptune-q1",
        prompt: "What contributes to Neptune's blue colour?",
        options: ["Iron dust", "Methane in its atmosphere", "Liquid water oceans", "Reflected sunlight from its rings"],
        correctIndex: 1,
        explanation: "Methane in Neptune's atmosphere absorbs red light, helping give the planet its blue hue.",
        difficulty: "easy",
      },
      {
        id: "neptune-q2",
        prompt: "How long does Neptune take to orbit the Sun?",
        options: ["About 16 Earth years", "About 84 Earth years", "About 165 Earth years", "About 12 Earth years"],
        correctIndex: 2,
        explanation: "Neptune's average distance of 30 AU gives it an orbital period of about 165 Earth years.",
        difficulty: "easy",
      },
      {
        id: "neptune-q3",
        prompt: "Which spacecraft flew past Neptune in 1989?",
        options: ["Pioneer 10", "Voyager 1", "Cassini", "Voyager 2"],
        correctIndex: 3,
        explanation: "Voyager 2 is the only spacecraft to have visited Neptune, flying past in 1989.",
        difficulty: "easy",
      },
      {
        id: "neptune-q4",
        prompt: "What should you expect to see when viewing Neptune through a backyard telescope?",
        options: [
          "A large striped disk like Jupiter",
          "A ring system clearly visible",
          "A tiny blue-green point or small disk that needs high magnification",
          "A bright object visible to the naked eye",
        ],
        correctIndex: 2,
        explanation: "Neptune is faint and distant, appearing as a small blue-green disk only at high magnification.",
        difficulty: "medium",
      },
      {
        id: "neptune-q5",
        prompt: "Who used Le Verrier's prediction to locate Neptune in 1846?",
        options: ["Johann Gottfried Galle", "Galileo Galilei", "William Herschel", "Edwin Hubble"],
        correctIndex: 0,
        explanation: "Galle found Neptune within about a degree of the position Le Verrier calculated.",
        difficulty: "medium",
      },
    ],
  },
  {
    id: "uranus",
    name: "Uranus",
    category: "planets",
    requiredLevel: 9,
    sortOrder: 18,
    kind: "planet",
    tagline: "The tilted ice giant that rolls around the Sun on its side.",
    description:
      "Uranus is the seventh planet from the Sun, an ice giant orbiting at about 2.9 billion km (19 AU). Its equatorial diameter is 51,118 km, about four times Earth's. It takes 84 Earth years to orbit the Sun and rotates on its axis in about 17 hours. Unusually, its axis is tilted 97.77°, so the planet rolls around the Sun almost on its side, giving each pole roughly 42 years of continuous sunlight followed by 42 years of darkness.\n\nMethane in its atmosphere gives Uranus its pale blue-green colour. It has 13 known faint rings and 28 known moons, named after characters from Shakespeare and other literature. Voyager 2 flew past in 1986, the only spacecraft visit so far. Under excellent dark skies Uranus can just be seen with the naked eye, but binoculars make the task much easier.",
    distanceText:
      "About 2.9 billion km (19 AU) from the Sun on average; from Earth it ranges from roughly 2.6 to 3.2 billion km.",
    magnitude: null,
    magnitudeNote:
      "Brightness varies with orbital geometry; the sky explorer computes it for the selected date. Uranus peaks near magnitude 5.6-5.7, near the naked-eye limit under very dark skies.",
    constellation: "Zodiac (varies)",
    bestViewing:
      "Around opposition each year, when Earth is between Uranus and the Sun. It then remains above the horizon all night and is at its brightest, though still a challenge for the naked eye.",
    observationTips:
      "Start with a finder chart or planetarium app and binoculars from a dark site. A telescope at 100x or more shows a small pale blue-green disk. Look for it on a moonless night, well away from city lights.",
    history:
      "William Herschel discovered Uranus in 1781, the first planet found with a telescope. He named it Georgium Sidus after King George III, but the name Uranus, after the Greek sky god, was eventually adopted.",
    image: {
      src: "/images/catalog/uranus.jpg",
      alt: "Uranus as a pale blue-green disk with faint rings against dark space",
    },
    sources: [
      { label: "NASA Science: Uranus", url: "https://science.nasa.gov/uranus/" },
      { label: "NASA Science: Uranus Facts", url: "https://science.nasa.gov/uranus/facts/" },
      { label: "NASA Science: Uranus Exploration", url: "https://science.nasa.gov/uranus/exploration/" },
      {
        label: "NASA NSSDC: Uranus Fact Sheet",
        url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html",
      },
    ],
    relatedIds: ["neptune", "saturn", "jupiter"],
    sky: { kind: "solar", body: "Uranus" },
    quiz: [
      {
        id: "uranus-q1",
        prompt: "What is unusual about Uranus's rotation?",
        options: [
          "It is tilted about 98°, so it rotates on its side",
          "It spins in the same direction as Venus",
          "It does not rotate",
          "It rotates once every 84 years",
        ],
        correctIndex: 0,
        explanation:
          "Uranus's 97.77° tilt makes it roll around the Sun almost on its side, giving each pole extreme seasons.",
        difficulty: "easy",
      },
      {
        id: "uranus-q2",
        prompt: "How long does Uranus take to orbit the Sun?",
        options: ["About 29 Earth years", "About 165 Earth years", "About 17 Earth years", "About 84 Earth years"],
        correctIndex: 3,
        explanation: "At an average distance of 19 AU, Uranus takes about 84 Earth years to complete one orbit.",
        difficulty: "easy",
      },
      {
        id: "uranus-q3",
        prompt: "Who discovered Uranus in 1781?",
        options: ["Galileo Galilei", "Johann Galle", "William Herschel", "Christiaan Huygens"],
        correctIndex: 2,
        explanation: "William Herschel found Uranus in 1781, making it the first planet discovered with a telescope.",
        difficulty: "easy",
      },
      {
        id: "uranus-q4",
        prompt: "What is the best way to identify Uranus from a dark site?",
        options: [
          "Look for a bright object with visible rings",
          "Use a finder chart and binoculars, looking for a faint steady point",
          "Wait for it to pass in front of the Moon",
          "Look for a fast-moving streak across the sky",
        ],
        correctIndex: 1,
        explanation: "Uranus is near the naked-eye limit, so a finder chart and binoculars are the usual first step.",
        difficulty: "medium",
      },
      {
        id: "uranus-q5",
        prompt: "Herschel wanted to name Uranus after which king?",
        options: ["King George III", "King Henry VIII", "King Charles II", "King James I"],
        correctIndex: 0,
        explanation: "Herschel proposed 'Georgium Sidus' in honour of King George III, but the name Uranus won out.",
        difficulty: "medium",
      },
    ],
  },
];
