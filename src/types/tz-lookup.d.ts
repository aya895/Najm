declare module "tz-lookup" {
  /** Look up the IANA time zone name for a latitude/longitude pair. Throws on invalid coordinates. */
  export default function tzlookup(latitude: number, longitude: number): string;
}
