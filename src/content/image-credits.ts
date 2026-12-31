import type { CatalogImageCredit } from "@/features/catalog/types";

/**
 * Attribution for the catalog imagery served from /public/images/catalog.
 * Every image was downloaded once from its Wikimedia Commons file page (build-time only)
 * and is redistributed under the license listed here. Keep this file free of quiz content:
 * it is imported by client components to show credit lines and tooltips.
 */
export const IMAGE_CREDITS: Record<string, CatalogImageCredit> = {
  moon: {
    credit: "Gregory H. Revera",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:FullMoon2010.jpg",
  },
  jupiter: {
    credit: "NASA, ESA, and A. Simon (Goddard Space Flight Center)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Jupiter_and_its_shrunken_Great_Red_Spot.jpg",
  },
  sirius: {
    credit: "NASA, ESA, H. Bond (STScI), and M. Barstow (University of Leicester)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Sirius_A_and_B_Hubble_photo.jpg",
  },
  saturn: {
    credit: "NASA / JPL / Space Science Institute",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Saturn_during_Equinox.jpg",
  },
  orion: {
    credit: "Rogelio Bernal Andreo",
    license: "CC BY-SA 3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Orion_Head_to_Toe.jpg",
  },
  mars: {
    credit: "ESA & MPS for OSIRIS Team (MPS/UPD/LAM/IAA/RSSD/INTA/UPM/DASP/IDA)",
    license: "CC BY-SA 3.0 IGO",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:OSIRIS_Mars_true_color.jpg",
  },
  "orion-nebula": {
    credit: "NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Orion Treasury Project Team",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg",
  },
  venus: {
    credit: "NASA/JPL-Caltech",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Venus_from_Mariner_10.jpg",
  },
  pleiades: {
    credit: "NASA, ESA, AURA/Caltech, Palomar Observatory",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Pleiades_large.jpg",
  },
  betelgeuse: {
    credit: "ALMA (ESO/NAOJ/NRAO)/E. O'Gorman/P. Kervella",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Betelgeuse_captured_by_ALMA.jpg",
  },
  "andromeda-galaxy": {
    credit: "Adam Evans",
    license: "CC BY 2.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Andromeda_Galaxy_(with_h-alpha).jpg",
  },
  polaris: {
    credit: "NASA/ESA/HST, G. Bacon (STScI)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Polaris_system.jpg",
  },
  "ursa-major": {
    credit: "Arya Anthony / IAU OAE",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Big_Dipper_(ann22042ah).jpg",
  },
  mercury: {
    credit: "NASA / Johns Hopkins University APL / Carnegie Institution of Washington",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Mercury_in_color_-_Prockter07-edit1.jpg",
  },
  "hercules-cluster": {
    credit: "NASA, ESA, and the Hubble Heritage Team (STScI/AURA)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Hubble_image_of_globular_cluster_M13_(opo0840a).jpg",
  },
  neptune: {
    credit: "NASA",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Neptune_Full.jpg",
  },
  "ring-nebula": {
    credit: "The Hubble Heritage Team (AURA/STScI/NASA)",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:M57_The_Ring_Nebula.JPG",
  },
  uranus: {
    credit: "NASA/JPL-Caltech",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Uranus2.jpg",
  },
  "lagoon-nebula": {
    credit: "NASA Hubble Space Telescope",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Heart_of_the_Lagoon_Nebula_(41562093111).jpg",
  },
  cassiopeia: {
    credit: "4shadoww",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cassiopeia_constellation.jpg",
  },
  "whirlpool-galaxy": {
    credit: "NASA and ESA",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Messier51_sRGB.jpg",
  },
  scorpius: {
    credit: "Akira Fujii",
    license: "Public domain",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Constellation_Scorpius_(ground-based_image)_(heic0211e).jpg",
  },
  sun: {
    credit: "NASA/SDO (AIA)",
    license: "Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA%27s_Solar_Dynamics_Observatory_-_20100819.jpg",
  },
  "sagittarius-a-star": {
    credit: "Kazunori Akiyama et al. (Event Horizon Telescope Collaboration)",
    license: "CC BY-SA 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:EHT_Sagittarius_A*.jpg",
  },
  "m87-black-hole": {
    credit: "Event Horizon Telescope",
    license: "CC BY 4.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Black_hole_-_Messier_87.jpg",
  },
};

/** Credit for a catalog object image; falls back to a generic credit line. */
export function getImageCredit(objectId: string): CatalogImageCredit {
  return (
    IMAGE_CREDITS[objectId] ?? {
      credit: "NASA and partner missions",
      license: "See object sources",
      sourceUrl: "https://commons.wikimedia.org/",
    }
  );
}
