"use client";

import * as React from "react";
import { Billboard, Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { PublicCatalogObject } from "@/features/catalog/public";
import { CATEGORY_META, type ObjectCategory } from "@/features/catalog/types";
import { horizontalToVector3, horizontalTransform, rotateJ2000ToHorizontal } from "@/lib/astronomy/coordinates";
import type { ObserverPoint } from "@/lib/astronomy/types";
import { brightNamedStars, constellationLabels, type SkyMarker, type SolarSky, type StarGeometry } from "../compute";

const LABEL_STYLE: React.CSSProperties = { pointerEvents: "none" };
const LABEL_OFFSET = "-translate-y-4";

function SkyLabel({ text, className, offset = true }: { text: string; className?: string; offset?: boolean }) {
  return (
    <Html center zIndexRange={[20, 0]} style={LABEL_STYLE}>
      <span
        className={`block whitespace-nowrap text-[11px] font-medium leading-4 tracking-[0.02em] text-ink ${offset ? LABEL_OFFSET : ""} ${className ?? ""}`}
        style={{ textShadow: "0 1px 4px rgba(2,4,14,0.95), 0 0 10px rgba(2,4,14,0.8)" }}
      >
        {text}
      </span>
    </Html>
  );
}

// ---------------------------------------------------------------------------
// Star field (5,044 catalogue stars as one Points draw call with a GPU shader)
// ---------------------------------------------------------------------------

function StarPoints({ starGeometry }: { starGeometry: StarGeometry }) {
  const dpr = useThree((state) => state.viewport.dpr);
  const pixelRatio = Math.min(2, dpr || 1);
  const geometry = React.useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(starGeometry.positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(starGeometry.colors, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(starGeometry.sizes, 1));
    return g;
  }, [starGeometry]);
  const material = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uPixelRatio: { value: pixelRatio } },
        vertexShader: `
 attribute float aSize;
 attribute vec3 color;
 uniform float uPixelRatio;
 varying vec3 vColor;
 void main() {
 vColor = color;
 gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
 gl_PointSize = aSize * uPixelRatio;
 }
 `,
        fragmentShader: `
 varying vec3 vColor;
 void main() {
 float d = length(gl_PointCoord - vec2(0.5));
 float core = smoothstep(0.5, 0.08, d);
 float halo = smoothstep(0.5, 0.24, d) * 0.45;
 float a = clamp(core + halo, 0.0, 1.0);
 vec3 bright = clamp(vColor * 1.24 + vec3(0.14), 0.0, 1.0);
 gl_FragColor = vec4(bright, a);
 }
 `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [pixelRatio],
  );
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  React.useEffect(() => () => material.dispose(), [material]);
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

function ConstellationLines({ positions }: { positions: Float32Array }) {
  const geometry = React.useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={2}>
      <lineBasicMaterial color="#8ca4ca" transparent opacity={0.34} depthWrite={false} />
    </lineSegments>
  );
}

// ---------------------------------------------------------------------------
// Ground, horizon ring and cardinal markers
// ---------------------------------------------------------------------------

const CARDINALS: { label: string; az: number; major: boolean }[] = [
  { label: "N", az: 0, major: true },
  { label: "NE", az: 45, major: false },
  { label: "E", az: 90, major: true },
  { label: "SE", az: 135, major: false },
  { label: "S", az: 180, major: true },
  { label: "SW", az: 225, major: false },
  { label: "W", az: 270, major: true },
  { label: "NW", az: 315, major: false },
];

function Ground() {
  return (
    <group>
      {/* Opaque lower hemisphere between the observer and the star sphere: every below-horizon
 star, constellation segment, planet and marker at unit radius is hidden behind it. */}
      <mesh renderOrder={1} frustumCulled={false}>
        <sphereGeometry args={[0.5, 64, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshBasicMaterial color="#070a1c" side={THREE.BackSide} />
      </mesh>
      {/* Horizon ring at unit radius around the observer (just above the ground plane). */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.0002}>
        <ringGeometry args={[1.0, 1.0045, 160]} />
        <meshBasicMaterial color="#8ca4ca" transparent opacity={0.42} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {CARDINALS.map(({ label, az, major }) => {
        const v = horizontalToVector3(0, az);
        return (
          <Html key={label} position={[v.x, 0.0002, v.z]} center zIndexRange={[25, 0]} style={LABEL_STYLE}>
            <span
              className={
                major
                  ? "block font-mono text-[11px] font-semibold tracking-[0.18em] text-cyan/90"
                  : "block font-mono text-[9px] font-medium tracking-[0.14em] text-ink-2/60"
              }
              style={{ textShadow: "0 1px 4px rgba(2,4,14,0.95)" }}
            >
              {label}
            </span>
          </Html>
        );
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Solar System bodies (Sun, Moon and seven planets) as lit spheres
// ---------------------------------------------------------------------------

type BodyVisual = { radius: number; color: string; glow?: string; basic?: boolean };

const SOLAR_VISUALS: Record<string, BodyVisual> = {
  Sun: { radius: 0.014, color: "#ffd27d", glow: "#ffb347", basic: true },
  Moon: { radius: 0.0088, color: "#dfe5f5", glow: "#cfd8ff" },
  Mercury: { radius: 0.0036, color: "#bdb6aa" },
  Venus: { radius: 0.0056, color: "#f1d9a8", glow: "#ffe3ad" },
  Mars: { radius: 0.0046, color: "#d9784e" },
  Jupiter: { radius: 0.0074, color: "#e3bf97", glow: "#ffe0b8" },
  Saturn: { radius: 0.0062, color: "#e8d5a0" },
  Uranus: { radius: 0.0042, color: "#a6e4ee" },
  Neptune: { radius: 0.004, color: "#6f9bff" },
};

function SolarBodies({
  solar,
  objects,
  markers,
  enabledCategories,
  selectedId,
  showLabels,
}: {
  solar: SolarSky;
  objects: readonly PublicCatalogObject[];
  markers: readonly SkyMarker[];
  enabledCategories: ReadonlySet<ObjectCategory>;
  selectedId: string | null;
  showLabels: boolean;
}) {
  const byBody = React.useMemo(() => {
    const map = new Map<string, { object: PublicCatalogObject; marker: SkyMarker }>();
    for (const object of objects) {
      if (object.sky.kind !== "solar") continue;
      const marker = markers.find((item) => item.id === object.id);
      if (marker) map.set(object.sky.body, { object, marker });
    }
    return map;
  }, [markers, objects]);

  const sunVector = markers.find(
    (marker) => marker.object.sky.kind === "solar" && marker.object.sky.body === "Sun",
  )?.vector;

  return (
    <group>
      {sunVector && (
        <directionalLight position={[sunVector.x * 10, sunVector.y * 10, sunVector.z * 10]} intensity={2.4} />
      )}
      <ambientLight intensity={0.55} />
      {solar.list.map((obs) => {
        const entry = byBody.get(obs.body);
        const visual = SOLAR_VISUALS[obs.body];
        if (!entry || !visual) return null;
        if (!enabledCategories.has(entry.object.category)) return null;
        const { object, marker } = entry;
        const v = marker.vector;
        const selected = selectedId === object.id;
        const radius = visual.radius;
        return (
          <group key={obs.body} position={[v.x, v.y, v.z]}>
            {visual.glow && (
              <Billboard>
                <mesh>
                  <circleGeometry args={[radius * (obs.body === "Sun" ? 5.2 : 3.6), 24]} />
                  <meshBasicMaterial
                    color={visual.glow}
                    transparent
                    opacity={obs.body === "Sun" ? 0.3 : 0.16}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              </Billboard>
            )}
            <mesh>
              <sphereGeometry args={[radius, 24, 24]} />
              {visual.basic ? (
                <meshBasicMaterial color={visual.color} />
              ) : (
                <meshStandardMaterial
                  color={visual.color}
                  roughness={0.9}
                  metalness={0}
                  emissive={visual.color}
                  emissiveIntensity={0.1}
                />
              )}
            </mesh>
            {selected && (
              <Billboard>
                <mesh>
                  <ringGeometry args={[radius * 2.5, radius * 2.5 + 0.0024, 36]} />
                  <meshBasicMaterial
                    color="#a9bede"
                    transparent
                    opacity={0.95}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh>
                  <ringGeometry args={[radius * 3.2, radius * 3.2 + 0.0012, 36, 1, 0, Math.PI * 2]} />
                  <meshBasicMaterial
                    color="#8ca4ca"
                    transparent
                    opacity={0.45}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </Billboard>
            )}
            {marker.aboveHorizon && (showLabels || selected) && (
              <SkyLabel text={object.name} offset={false} className={selected ? "!text-cyan" : "text-ink"} />
            )}
          </group>
        );
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Fixed catalog markers (stars, constellations, nebulae, galaxies, clusters, black holes)
// ---------------------------------------------------------------------------

function MarkerGlyph({
  category,
  kind,
  selected,
}: {
  category: ObjectCategory;
  kind: PublicCatalogObject["kind"];
  selected: boolean;
}) {
  const accent = CATEGORY_META[category].accent;
  return (
    <>
      {kind === "star" && (
        <>
          <mesh>
            <circleGeometry args={[0.012, 16]} />
            <meshBasicMaterial color={accent} transparent opacity={0.95} depthWrite={false} />
          </mesh>
          <mesh>
            <circleGeometry args={[0.03, 16]} />
            <meshBasicMaterial
              color={accent}
              transparent
              opacity={0.16}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
      {kind === "constellation" && (
        <mesh>
          <ringGeometry args={[0.016, 0.0185, 28]} />
          <meshBasicMaterial color={accent} transparent opacity={0.75} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
      {kind === "black-hole" && (
        <>
          <mesh>
            <ringGeometry args={[0.018, 0.021, 28]} />
            <meshBasicMaterial color="#f7f2ee" transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          {[0, 1, 2, 3].map((index) => (
            <group key={index} rotation-z={(index * Math.PI) / 2}>
              <mesh position={[0, 0.034, 0]}>
                <planeGeometry args={[0.0018, 0.012]} />
                <meshBasicMaterial
                  color="#f7f2ee"
                  transparent
                  opacity={0.85}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          ))}
        </>
      )}
      {(kind === "nebula" || kind === "galaxy" || kind === "cluster") && (
        <>
          <mesh>
            <ringGeometry args={[0.011, 0.014, 4]} />
            <meshBasicMaterial color={accent} transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh>
            <circleGeometry args={[0.007, 4]} />
            <meshBasicMaterial color={accent} transparent opacity={0.38} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
      {selected && (
        <mesh>
          <ringGeometry args={[0.033, 0.036, 36]} />
          <meshBasicMaterial color="#a9bede" transparent opacity={0.95} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </>
  );
}

function FixedMarkers({
  markers,
  enabledCategories,
  selectedId,
  showLabels,
}: {
  markers: readonly SkyMarker[];
  enabledCategories: ReadonlySet<ObjectCategory>;
  selectedId: string | null;
  showLabels: boolean;
}) {
  return (
    <group>
      {markers.map((marker) => {
        if (marker.object.sky.kind !== "fixed") return null;
        if (!enabledCategories.has(marker.object.category)) return null;
        const selected = selectedId === marker.id;
        const v = marker.vector;
        return (
          <Billboard key={marker.id} position={[v.x, v.y, v.z]}>
            <MarkerGlyph category={marker.object.category} kind={marker.object.kind} selected={selected} />
            {marker.aboveHorizon && (showLabels || selected) && (
              <Html position={[0, 0.042, 0]} center zIndexRange={[18, 0]} style={LABEL_STYLE}>
                <span
                  className={`block whitespace-nowrap text-[11px] font-medium leading-4 ${selected ? "text-cyan" : "text-ink"}`}
                  style={{ textShadow: "0 1px 4px rgba(2,4,14,0.95), 0 0 10px rgba(2,4,14,0.8)" }}
                >
                  {marker.object.name}
                </span>
              </Html>
            )}
          </Billboard>
        );
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Labels: constellation names and bright named stars
// ---------------------------------------------------------------------------

function TextureLabels({
  date,
  point,
  showConstellations,
  showLabels,
  catalogStarNames,
}: {
  date: Date;
  point: ObserverPoint;
  showConstellations: boolean;
  showLabels: boolean;
  catalogStarNames: ReadonlySet<string>;
}) {
  const showConstellationNames = showLabels && showConstellations;
  const constellationPositions = React.useMemo(() => {
    if (!showConstellationNames) return [];
    const transform = horizontalTransform(date, point);
    const out: { id: string; name: string; alt: number; x: number; z: number; y: number }[] = [];
    for (const c of constellationLabels()) {
      const h = rotateJ2000ToHorizontal(c.raDeg, c.decDeg, transform);
      if (h.altitude < 5) continue;
      const v = horizontalToVector3(h.altitude, h.azimuth);
      out.push({ id: c.id, name: c.name, alt: h.altitude, x: v.x, y: v.y, z: v.z });
    }
    return out.sort((a, b) => b.alt - a.alt).slice(0, 40);
  }, [date, point, showConstellationNames]);

  const starPositions = React.useMemo(() => {
    if (!showLabels) return [];
    const transform = horizontalTransform(date, point);
    const out: { key: string; name: string; alt: number; x: number; y: number; z: number }[] = [];
    for (const star of brightNamedStars()) {
      if (!star.name || catalogStarNames.has(star.name)) continue;
      const h = rotateJ2000ToHorizontal(star.ra * 15, star.dec, transform);
      if (h.altitude < 4) continue;
      const v = horizontalToVector3(h.altitude, h.azimuth);
      out.push({ key: `${star.hip}`, name: star.name, alt: h.altitude, x: v.x, y: v.y, z: v.z });
    }
    return out.sort((a, b) => b.alt - a.alt).slice(0, 16);
  }, [catalogStarNames, date, point, showLabels]);

  if (!showLabels) return null;
  return (
    <group>
      {constellationPositions.map((c) => (
        <Html key={c.id} position={[c.x, c.y, c.z]} center zIndexRange={[12, 0]} style={LABEL_STYLE}>
          <span
            className="block whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.2em] text-muted/55"
            style={{ textShadow: "0 1px 4px rgba(2,4,14,0.95)" }}
          >
            {c.name}
          </span>
        </Html>
      ))}
      {starPositions.map((star) => (
        <Html key={star.key} position={[star.x, star.y, star.z]} center zIndexRange={[14, 0]} style={LABEL_STYLE}>
          <span
            className="block -translate-y-3 whitespace-nowrap text-[10px] font-medium tracking-[0.04em] text-ink-2/70"
            style={{ textShadow: "0 1px 4px rgba(2,4,14,0.95)" }}
          >
            {star.name}
          </span>
        </Html>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------

export type SkySceneProps = {
  date: Date;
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
};

/** The whole calculated sky dome: stars, constellation figures, Solar System bodies, markers, ground. */
export function SkyScene({
  date,
  point,
  objects,
  markers,
  solar,
  starGeometry,
  constellationPositions,
  showConstellations,
  showLabels,
  enabledCategories,
  selectedId,
}: SkySceneProps) {
  const catalogStarNames = React.useMemo(
    () => new Set(objects.filter((object) => object.kind === "star").map((object) => object.name)),
    [objects],
  );

  return (
    <>
      <color attach="background" args={["#070a1c"]} />
      <StarPoints starGeometry={starGeometry} />
      {showConstellations && <ConstellationLines positions={constellationPositions} />}
      <Ground />
      <SolarBodies
        solar={solar}
        objects={objects}
        markers={markers}
        enabledCategories={enabledCategories}
        selectedId={selectedId}
        showLabels={showLabels}
      />
      <FixedMarkers
        markers={markers}
        enabledCategories={enabledCategories}
        selectedId={selectedId}
        showLabels={showLabels}
      />
      <TextureLabels
        date={date}
        point={point}
        showConstellations={showConstellations}
        showLabels={showLabels}
        catalogStarNames={catalogStarNames}
      />
    </>
  );
}
