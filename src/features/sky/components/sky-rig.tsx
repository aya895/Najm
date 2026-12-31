/* eslint-disable react-hooks/refs, react-hooks/immutability -- The R3F camera, pointer refs and
 Three.js object transforms are imperative by design; they are only mutated in effects and
 frame callbacks, never observed by React's render output. */ "use client";

import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { SkyMarker } from "../compute";

export const DEFAULT_SKY_FOV = 65;
export const DEFAULT_SKY_PITCH = 16; // Tilts view slightly upward to lower the horizon and show more sky.
export const MIN_SKY_FOV = 24;
export const MAX_SKY_FOV = 90;

export type SkyViewController = {
  /** Rotate the view by degrees (positive yaw = look left, positive pitch = look up). */
  lookBy: (dyawDeg: number, dpitchDeg: number) => void;
  /** Change vertical field of view by degrees (positive = zoom out). */
  zoomBy: (deltaFovDeg: number) => void;
  reset: () => void;
};

type ViewState = {
  yaw: number;
  pitch: number;
  fov: number;
  yawVel: number;
  pitchVel: number;
  dragging: boolean;
};

type DragState = { id: number; lastX: number; lastY: number; moved: number; startedAt: number; lastAt: number };
type PinchState = { dist: number; fov: number };

function clampPitch(deg: number): number {
  return Math.min(90, Math.max(-38, deg));
}
function clampFov(deg: number): number {
  return Math.min(MAX_SKY_FOV, Math.max(MIN_SKY_FOV, deg));
}

/**
 * Camera controller for the sky dome: the camera sits at the centre of the unit sphere and only
 * rotates. Handles drag-look with inertia, wheel and two-finger pinch zoom, tap/click picking
 * (angular proximity to markers), and exposes an imperative controller for keyboard controls.
 */
export function SkyRig({
  controllerRef,
  markers,
  onPick,
  reducedMotion,
}: {
  controllerRef: React.RefObject<SkyViewController | null>;
  markers: readonly SkyMarker[];
  onPick: (objectId: string | null) => void;
  reducedMotion: boolean;
}) {
  const { gl, camera } = useThree();
  const view = React.useRef<ViewState>({
    yaw: 0,
    pitch: DEFAULT_SKY_PITCH,
    fov: DEFAULT_SKY_FOV,
    yawVel: 0,
    pitchVel: 0,
    dragging: false,
  });
  const dragRef = React.useRef<DragState | null>(null);
  const pointersRef = React.useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = React.useRef<PinchState | null>(null);
  const markersRef = React.useRef(markers);
  const onPickRef = React.useRef(onPick);
  const reducedRef = React.useRef(reducedMotion);
  const raycaster = React.useMemo(() => new THREE.Raycaster(), []);
  const ndc = React.useMemo(() => new THREE.Vector2(), []);

  markersRef.current = markers;
  onPickRef.current = onPick;
  reducedRef.current = reducedMotion;

  React.useEffect(() => {
    controllerRef.current = {
      lookBy(dyawDeg, dpitchDeg) {
        const v = view.current;
        v.yaw += dyawDeg;
        v.pitch = clampPitch(v.pitch + dpitchDeg);
        v.yawVel = 0;
        v.pitchVel = 0;
      },
      zoomBy(deltaFovDeg) {
        view.current.fov = clampFov(view.current.fov + deltaFovDeg);
      },
      reset() {
        const v = view.current;
        v.yaw = 0;
        v.pitch = DEFAULT_SKY_PITCH;
        v.fov = DEFAULT_SKY_FOV;
        v.yawVel = 0;
        v.pitchVel = 0;
      },
    };
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef]);

  React.useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = "none";
    el.style.cursor = "grab";

    const pickAt = (clientX: number, clientY: number): string | null => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const dir = raycaster.ray.direction;
      const tolerance = Math.min(0.06, Math.max(0.022, 0.016 + 0.0003 * view.current.fov));
      const minDot = Math.cos(tolerance);
      let bestId: string | null = null;
      let bestDot = minDot;
      for (const marker of markersRef.current) {
        if (!marker.aboveHorizon) continue;
        const dot = dir.x * marker.vector.x + dir.y * marker.vector.y + dir.z * marker.vector.z;
        if (dot > bestDot) {
          bestDot = dot;
          bestId = marker.id;
        }
      }
      return bestId;
    };

    const pinchDistance = (): number => {
      const pts = Array.from(pointersRef.current.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (event: PointerEvent) => {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        /* capture can fail for synthetic events */
      }
      const v = view.current;
      v.yawVel = 0;
      v.pitchVel = 0;
      if (pointersRef.current.size === 1) {
        dragRef.current = {
          id: event.pointerId,
          lastX: event.clientX,
          lastY: event.clientY,
          moved: 0,
          startedAt: performance.now(),
          lastAt: performance.now(),
        };
        v.dragging = true;
        el.style.cursor = "grabbing";
      } else if (pointersRef.current.size === 2) {
        pinchRef.current = { dist: pinchDistance(), fov: v.fov };
        if (dragRef.current) dragRef.current.moved = 999;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointersRef.current.has(event.pointerId)) {
        if (event.pointerType === "mouse") {
          const over = pickAt(event.clientX, event.clientY);
          el.style.cursor = dragRef.current ? "grabbing" : over ? "pointer" : "grab";
        }
        return;
      }
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const v = view.current;
      const pts = pointersRef.current;

      if (pts.size >= 2 && pinchRef.current) {
        const dist = pinchDistance();
        if (dist > 0 && pinchRef.current.dist > 0) {
          v.fov = clampFov((pinchRef.current.fov * pinchRef.current.dist) / dist);
        }
        v.dragging = true;
        return;
      }

      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastAt) / 1000;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastAt = now;
      const k = 0.11 * (v.fov / DEFAULT_SKY_FOV);
      v.yaw += dx * k;
      v.pitch = clampPitch(v.pitch + dy * k);
      // Velocity in degrees per second for inertia (skip jittery giant flings).
      v.yawVel = Math.max(-300, Math.min(300, (dx * k) / dt));
      v.pitchVel = Math.max(-220, Math.min(220, (dy * k) / dt));
    };

    const endPointer = (event: PointerEvent, allowPick: boolean) => {
      const drag = dragRef.current;
      const wasTracked = pointersRef.current.has(event.pointerId);
      pointersRef.current.delete(event.pointerId);
      if (pointersRef.current.size < 2) pinchRef.current = null;
      if (drag && drag.id === event.pointerId) {
        const duration = performance.now() - drag.startedAt;
        const isTap = allowPick && drag.moved < 7 && duration < 650;
        if (isTap) {
          onPickRef.current(pickAt(event.clientX, event.clientY));
        } else if (performance.now() - drag.lastAt > 120) {
          view.current.yawVel = 0;
          view.current.pitchVel = 0;
        }
        dragRef.current = null;
        if (pointersRef.current.size === 0) {
          view.current.dragging = false;
          el.style.cursor = "grab";
        }
      }
      if (wasTracked) {
        try {
          el.releasePointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
      }
    };

    const onPointerUp = (event: PointerEvent) => endPointer(event, true);
    const onPointerCancel = (event: PointerEvent) => endPointer(event, false);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      view.current.fov = clampFov(view.current.fov + event.deltaY * 0.03);
    };
    const onContextMenu = (event: Event) => event.preventDefault();

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerCancel);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("contextmenu", onContextMenu);
    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerCancel);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("contextmenu", onContextMenu);
    };
  }, [camera, gl, ndc, raycaster]);

  useFrame((_, delta) => {
    const v = view.current;
    const dt = Math.min(0.05, Math.max(0.001, delta));
    if (!v.dragging && !reducedRef.current) {
      if (Math.abs(v.yawVel) > 0.5 || Math.abs(v.pitchVel) > 0.5) {
        v.yaw += v.yawVel * dt;
        v.pitch = clampPitch(v.pitch + v.pitchVel * dt);
        const decay = Math.exp(-4.2 * dt);
        v.yawVel *= decay;
        v.pitchVel *= decay;
      } else {
        v.yawVel = 0;
        v.pitchVel = 0;
      }
    }
    const cam = camera as THREE.PerspectiveCamera;
    cam.rotation.order = "YXZ";
    cam.rotation.set((v.pitch * Math.PI) / 180, (v.yaw * Math.PI) / 180, 0);
    if (Math.abs(cam.fov - v.fov) > 0.001) {
      cam.fov = v.fov;
      cam.updateProjectionMatrix();
    }
  });

  return null;
}
