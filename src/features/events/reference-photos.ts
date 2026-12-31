import type { EventCategory } from "@/lib/events/types";

export type EventReferencePhoto = {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  license: string;
  sourceUrl: string;
};

/**
 * Real reference photographs of previous occurrences for every event category.
 * Always captioned as a past occurrence so visitors never mistake it for a forecast.
 */
export const EVENT_CATEGORY_PHOTOS: Record<EventCategory, EventReferencePhoto> = {
  "meteor-shower": {
    src: "/images/events/meteor-shower.jpg",
    alt: "A bright Perseid meteor streaking across a dark starry sky during the August 2015 shower",
    caption:
      "Reference photograph of a previous occurrence: a Perseid meteor captured from Spruce Knob, West Virginia (August 2015).",
    credit: "NASA / Bill Ingalls",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Perseid_Meteor_Shower_(201508130002HQ).jpg",
  },
  "lunar-eclipse": {
    src: "/images/events/lunar-eclipse.jpg",
    alt: "A total lunar eclipse glowing copper-red above Earth's horizon, photographed from the International Space Station",
    caption:
      "Reference photograph of a previous occurrence: a total lunar eclipse (Blood Moon) photographed from the ISS.",
    credit: "NASA",
    license: "Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:The_lunar_eclipse,_also_known_as_the_Blood_Moon,_above_Earth%27s_horizon_(iss073e0611600).jpg",
  },
  "solar-eclipse": {
    src: "/images/events/solar-eclipse.jpg",
    alt: "The Sun's corona shining around the silhouetted Moon during the August 2017 total solar eclipse",
    caption:
      "Reference photograph of a previous occurrence: the August 21, 2017 total solar eclipse photographed from a NASA aircraft.",
    credit: "NASA / Armstrong Flight Research Center",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:2017_Total_Solar_Eclipse_(AFRC2017-0233-005).jpg",
  },
  conjunction: {
    src: "/images/events/conjunction.jpg",
    alt: "Saturn and Jupiter appearing close together in twilight during the December 2020 Great Conjunction",
    caption:
      "Reference photograph of a previous occurrence: Saturn and Jupiter meeting at twilight during the December 21, 2020 Great Conjunction.",
    credit: "NASA / Bill Ingalls",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Saturn_and_Jupiter_Conjunction_(NHQ202012210001).jpg",
  },
  opposition: {
    src: "/images/events/opposition.jpg",
    alt: "True-color view of Mars showing its dusty continents and bright polar cap",
    caption:
      "Reference photograph of a planet at its bright, close appearance (Mars captured in true color by ESA's Rosetta OSIRIS camera).",
    credit: "ESA & MPS / OSIRIS Team",
    license: "CC BY-SA 3.0 IGO",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:OSIRIS_Mars_true_color.jpg",
  },
  other: {
    src: "/images/events/season-marker.jpg",
    alt: "Full sunlit Earth photographed from space by the Apollo 17 crew",
    caption:
      "Reference photograph: Earth in sunlight — equinoxes and solstices mark the tilt of our planet as it orbits the Sun.",
    credit: "NASA / Apollo 17 Crew",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:The_Blue_Marble.jpg",
  },
};

export function getEventReferencePhoto(eventKey: string, category: EventCategory): EventReferencePhoto {
  if (category === "opposition") {
    if (eventKey.includes("jupiter")) {
      return {
        src: "/images/catalog/jupiter.jpg",
        alt: "Jupiter showing its cloud bands and Great Red Spot",
        caption:
          "Reference photograph: Jupiter imaged by the Hubble Space Telescope — similar to how bright it shines near opposition.",
        credit: "NASA, ESA, and A. Simon (GSFC)",
        license: "Public domain",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Jupiter_and_its_shrunken_Great_Red_Spot.jpg",
      };
    }
    if (eventKey.includes("saturn")) {
      return {
        src: "/images/catalog/saturn.jpg",
        alt: "Saturn and its ring system illuminated from the side",
        caption:
          "Reference photograph: Saturn captured by Cassini — an opposition brings the ringed planet closest and brightest for the year.",
        credit: "NASA / JPL / Space Science Institute",
        license: "Public domain",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Saturn_during_Equinox.jpg",
      };
    }
  }
  return EVENT_CATEGORY_PHOTOS[category];
}
