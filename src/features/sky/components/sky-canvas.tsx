"use client";

import * as React from "react";
import { Canvas } from "@react-three/fiber";
import type { PublicCatalogObject } from "@/features/catalog/public";
import type { ObjectCategory } from "@/features/catalog/types";
import type { ObserverPoint } from "@/lib/astronomy/types";
import type { SkyMarker, SolarSky, StarGeometry } from "../compute";
import { DEFAULT_SKY_FOV, SkyRig, type SkyViewController } from "./sky-rig";
import { SkyScene } from "./sky-scene";

export type SkyCanvasProps = {
  dateMs: number;
  point: ObserverPoint;
  objects: readonly PublicCatalogObject[];
  markers: readonly SkyMarker[];
  solar: SolarSky;
  starGeometry: StarGeometry;
  constellationPositions: Float32Array;
  showConstellations: boolean;
  showLabels: boolean;
  enabledCategories: ReadonlySet<ObjectCategory>;
  selectedId: string | null;
  onPick: (objectId: string | null) => void;
  controllerRef: React.RefObject<SkyViewController | null>;
  reducedMotion: boolean;
};

/**
 * R3F canvas host. Loaded with `next/dynamic` + `ssr: false` so three.js and the star/constellation
 * datasets stay out of the initial bundle and never run on the server.
 */
export default function SkyCanvas(props: SkyCanvasProps) {
  const { dateMs, point } = props;
  const date = React.useMemo(() => new Date(dateMs), [dateMs]);

  return (
    <Canvas
      className="!absolute !inset-0 !h-full !w-full"
      dpr={[1, 2]}
      frameloop="always"
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      camera={{ fov: DEFAULT_SKY_FOV, near: 0.05, far: 80, position: [0, 0, 0] }}
      onCreated={({ gl }) => {
        gl.setClearColor("#070a1c", 1);
      }}
    >
      <SkyRig
        controllerRef={props.controllerRef}
        markers={props.markers}
        onPick={props.onPick}
        reducedMotion={props.reducedMotion}
      />
      <SkyScene
        date={date}
        point={point}
        objects={props.objects}
        markers={props.markers}
        solar={props.solar}
        starGeometry={props.starGeometry}
        constellationPositions={props.constellationPositions}
        showConstellations={props.showConstellations}
        showLabels={props.showLabels}
        enabledCategories={props.enabledCategories}
        selectedId={props.selectedId}
      />
    </Canvas>
  );
}
