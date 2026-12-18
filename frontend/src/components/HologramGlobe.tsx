"use client";

import { useEffect, useRef } from "react";
import type { LocationMatch } from "@/lib/types";

interface HologramGlobeProps {
  location: LocationMatch;
  tempLabel?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// Simplified continental polygons [lat, lon] so the hologram renders recognizable Earth landmasses
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [
    [70, -162], [71, -156], [69, -135], [70, -110], [63, -92], [55, -78],
    [52, -56], [45, -66], [41, -70], [35, -75], [25, -80], [29, -85],
    [29, -95], [21, -97], [21, -87], [15, -84], [9, -79], [8, -83],
    [16, -95], [23, -106], [32, -117], [38, -123], [48, -125], [58, -137],
    [60, -148], [55, -160], [63, -166], [70, -162],
  ],
  // Greenland
  [
    [83, -34], [80, -18], [72, -22], [65, -38], [60, -44], [65, -52],
    [73, -56], [78, -68], [82, -52], [83, -34],
  ],
  // South America
  [
    [11, -74], [10, -62], [6, -53], [0, -49], [-5, -35], [-13, -38],
    [-23, -42], [-34, -53], [-41, -64], [-53, -68], [-55, -70], [-46, -75],
    [-33, -72], [-18, -71], [-5, -81], [4, -77], [11, -74],
  ],
  // Europe + UK/Scandinavia
  [
    [36, -9], [43, -9], [44, -2], [48, -5], [51, 2], [54, 8], [58, 6],
    [63, 6], [70, 20], [70, 30], [66, 40], [58, 45], [50, 40], [45, 36],
    [41, 29], [38, 24], [40, 18], [44, 12], [41, 14], [38, 12], [43, 5],
    [41, 2], [37, -2], [36, -9],
  ],
  // Great Britain
  [
    [50, -5], [54, -3], [58, -5], [57, -2], [53, 0], [51, 1], [50, -5],
  ],
  // Africa
  [
    [35, -6], [37, 10], [32, 15], [31, 32], [22, 37], [12, 44], [11, 51],
    [2, 45], [-6, 39], [-15, 40], [-26, 33], [-34, 25], [-34, 18], [-22, 14],
    [-12, 13], [-1, 9], [5, 2], [5, -8], [15, -17], [25, -15], [35, -6],
  ],
  // Asia + India + SE Asia
  [
    [42, 28], [46, 48], [55, 60], [68, 68], [73, 105], [71, 140], [66, 172],
    [60, 165], [53, 141], [43, 132], [38, 122], [31, 122], [22, 114], [20, 106],
    [12, 109], [9, 105], [13, 100], [2, 103], [8, 98], [17, 96], [22, 91],
    [16, 81], [8, 77], [19, 73], [24, 67], [25, 57], [27, 49], [13, 45],
    [22, 39], [31, 33], [37, 27], [42, 28],
  ],
  // Japan
  [
    [31, 130], [35, 136], [38, 141], [44, 145], [43, 141], [37, 137], [34, 131], [31, 130],
  ],
  // Australia
  [
    [-12, 131], [-12, 136], [-15, 141], [-11, 142], [-20, 149], [-28, 153],
    [-38, 149], [-38, 140], [-32, 132], [-34, 115], [-22, 114], [-15, 124], [-12, 131],
  ],
];

function pointInPolygon(lat: number, lon: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isLand(lat: number, lon: number): boolean {
  return CONTINENT_POLYGONS.some((poly) => pointInPolygon(lat, lon, poly));
}

function latLonToVec3(latDeg: number, lonDeg: number, r = 1): Vec3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    x: r * Math.cos(lat) * Math.sin(lon),
    y: r * Math.sin(lat),
    z: r * Math.cos(lat) * Math.cos(lon),
  };
}

function rotatePoint(p: Vec3, yaw: number, pitch: number): Vec3 {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = p.y * cosP - z1 * sinP;
  const z2 = p.y * sinP + z1 * cosP;

  return { x: x1, y: y2, z: z2 };
}

interface GlobePoint {
  vec: Vec3;
  land: boolean;
}

// Precompute 1,100 Fibonacci sphere points once
const SPHERE_POINTS: GlobePoint[] = (() => {
  const pts: GlobePoint[] = [];
  const total = 1100;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < total; i++) {
    const y = 1 - (i / (total - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const lat = (Math.asin(y) * 180) / Math.PI;
    const lon = (Math.atan2(x, z) * 180) / Math.PI;
    pts.push({ vec: { x, y, z }, land: isLand(lat, lon) });
  }
  return pts;
})();

const ORBITAL_RINGS = [
  { tiltX: 0.42, tiltZ: 0.28, radiusScale: 1.24, speed: 0.55, color: "rgba(56, 189, 248, 0.34)" },
  { tiltX: -0.68, tiltZ: -0.45, radiusScale: 1.33, speed: -0.38, color: "rgba(125, 211, 252, 0.22)" },
  { tiltX: 1.12, tiltZ: 0.14, radiusScale: 1.18, speed: 0.72, color: "rgba(52, 211, 153, 0.24)" },
];

export function HologramGlobe({ location, tempLabel }: HologramGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    yawOffset: 0,
    pitchOffset: 0,
    vx: 0,
    vy: 0,
  });

  useEffect(() => {
    // Reset manual tilt gently when user picks a new city so target centers nicely
    dragRef.current.yawOffset = 0;
    dragRef.current.pitchOffset = 0;
  }, [location.latitude, location.longitude]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let currentYaw = (-location.longitude * Math.PI) / 180;
    let currentPitch = (location.latitude * Math.PI) / 180 * 0.6;
    let t = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(280, rect.width);
      const h = Math.max(280, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h * 0.44;
      const radius = Math.min(w, h) * 0.31;

      if (!reduceMotion) {
        t += 0.016;
        if (!dragRef.current.active) {
          dragRef.current.yawOffset += dragRef.current.vx + 0.0024;
          dragRef.current.pitchOffset = Math.max(
            -0.9,
            Math.min(0.9, dragRef.current.pitchOffset + dragRef.current.vy),
          );
          dragRef.current.vx *= 0.92;
          dragRef.current.vy *= 0.92;
        }
      }

      const targetYaw = (-location.longitude * Math.PI) / 180 + dragRef.current.yawOffset;
      const targetPitch = Math.max(
        -1.05,
        Math.min(1.05, (location.latitude * Math.PI) / 180 * 0.6 + dragRef.current.pitchOffset),
      );

      currentYaw += (targetYaw - currentYaw) * 0.09;
      currentPitch += (targetPitch - currentPitch) * 0.09;

      // 1. Holographic projector base ring & upward optical beams
      const baseY = cy + radius * 1.44;
      const baseRx = radius * 0.96;
      const baseRy = radius * 0.22;

      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, baseY, baseRx, baseRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
      ctx.beginPath();
      ctx.ellipse(cx, baseY, baseRx * 0.58, baseRy * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Projector light cones (flat geometric lines)
      for (const side of [-1, 1]) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
        ctx.beginPath();
        ctx.moveTo(cx + side * baseRx * 0.55, baseY);
        ctx.lineTo(cx + side * radius * 0.98, cy);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();

      // 2. Back half of tilted 3D gyroscopic orbital rings
      const drawOrbitalRing = (backPass: boolean) => {
        for (const ring of ORBITAL_RINGS) {
          const ringR = radius * ring.radiusScale;
          ctx.beginPath();
          let open = false;
          for (let i = 0; i <= 96; i++) {
            const a = (i / 96) * Math.PI * 2;
            const raw: Vec3 = { x: Math.cos(a) * ringR, y: 0, z: Math.sin(a) * ringR };
            // Tilt ring in 3D
            const y1 = raw.y * Math.cos(ring.tiltX) - raw.z * Math.sin(ring.tiltX);
            const z1 = raw.y * Math.sin(ring.tiltX) + raw.z * Math.cos(ring.tiltX);
            const x2 = raw.x * Math.cos(ring.tiltZ) - y1 * Math.sin(ring.tiltZ);
            const y2 = raw.x * Math.sin(ring.tiltZ) + y1 * Math.cos(ring.tiltZ);

            const isBack = z1 < 0;
            if (isBack === backPass) {
              const sx = cx + x2;
              const sy = cy - y2;
              if (!open) {
                ctx.moveTo(sx, sy);
                open = true;
              } else {
                ctx.lineTo(sx, sy);
              }
            } else {
              open = false;
            }
          }
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = backPass ? 0.7 : 1.1;
          ctx.stroke();

          // Orbiting telemetry node on front pass
          if (!backPass) {
            const satA = t * ring.speed + ring.tiltX * 3;
            const raw: Vec3 = { x: Math.cos(satA) * ringR, y: 0, z: Math.sin(satA) * ringR };
            const y1 = raw.y * Math.cos(ring.tiltX) - raw.z * Math.sin(ring.tiltX);
            const z1 = raw.y * Math.sin(ring.tiltX) + raw.z * Math.cos(ring.tiltX);
            const x2 = raw.x * Math.cos(ring.tiltZ) - y1 * Math.sin(ring.tiltZ);
            const y2 = raw.x * Math.sin(ring.tiltZ) + y1 * Math.cos(ring.tiltZ);
            if (z1 >= 0) {
              ctx.fillStyle = "#BAE6FD";
              ctx.beginPath();
              ctx.arc(cx + x2, cy - y2, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      };

      drawOrbitalRing(true);

      // 3. Spherical Fibonacci Hologram Point Cloud (depth-sorted)
      const rotatedPts = SPHERE_POINTS.map((pt) => ({
        p: rotatePoint(pt.vec, currentYaw, currentPitch),
        land: pt.land,
      })).sort((a, b) => a.p.z - b.p.z);

      for (const { p, land } of rotatedPts) {
        const depth = (p.z + 1) * 0.5; // 0 = far back, 1 = front
        const sx = cx + p.x * radius;
        const sy = cy - p.y * radius;
        if (land) {
          const alpha = 0.14 + depth * 0.82;
          ctx.fillStyle = depth > 0.65 ? `rgba(186, 230, 253, ${alpha.toFixed(2)})` : `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, depth > 0.55 ? 1.65 : 1.15, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.z > -0.2) {
          const alpha = 0.04 + depth * 0.14;
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
          ctx.fillRect(sx, sy, 1.1, 1.1);
        }
      }

      // 4. Crisp Holographic Continent Outlines (front hemisphere)
      for (const poly of CONTINENT_POLYGONS) {
        ctx.beginPath();
        let open = false;
        for (const [lat, lon] of poly) {
          const p = rotatePoint(latLonToVec3(lat, lon), currentYaw, currentPitch);
          if (p.z > 0.02) {
            const sx = cx + p.x * radius;
            const sy = cy - p.y * radius;
            if (!open) {
              ctx.moveTo(sx, sy);
              open = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            open = false;
          }
        }
        ctx.strokeStyle = "rgba(125, 211, 252, 0.58)";
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }

      // 5. Atmospheric Scan Sweep across the sphere
      if (!reduceMotion) {
        const scanNorm = Math.sin(t * 1.1); // -1 to 1
        const scanY = cy + scanNorm * radius * 0.86;
        const halfChord = Math.sqrt(Math.max(0, radius * radius - (scanY - cy) ** 2));
        ctx.strokeStyle = "rgba(125, 211, 252, 0.42)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - halfChord, scanY);
        ctx.lineTo(cx + halfChord, scanY);
        ctx.stroke();
      }

      // 6. Outer Atmospheric Shell Rim
      ctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.02, 0, Math.PI * 2);
      ctx.stroke();

      // 7. Front half of orbital rings
      drawOrbitalRing(false);

      // 8. Target City 3D Vertical Altitude Beacon
      const surface = rotatePoint(
        latLonToVec3(location.latitude, location.longitude, 1.0),
        currentYaw,
        currentPitch,
      );
      const elevated = rotatePoint(
        latLonToVec3(location.latitude, location.longitude, 1.24),
        currentYaw,
        currentPitch,
      );

      if (surface.z > -0.05) {
        const sx = cx + surface.x * radius;
        const sy = cy - surface.y * radius;
        const ex = cx + elevated.x * radius;
        const ey = cy - elevated.y * radius;

        // Expanding target ring on surface
        const pulse = reduceMotion ? 9 : 5 + ((t * 14) % 16);
        const alpha = reduceMotion ? 0.65 : Math.max(0, 1 - (pulse - 5) / 16);
        ctx.strokeStyle = `rgba(245, 158, 11, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Vertical beam from surface to callout tip
        ctx.strokeStyle = "#F59E0B";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.fillStyle = "#FBBF24";
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Clean label line
        const dir = ex >= cx ? 1 : -1;
        ctx.strokeStyle = "rgba(245, 158, 11, 0.7)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex + dir * 24, ey - 8);
        ctx.stroke();

        const labelText = `${location.name.toUpperCase()}${tempLabel ? ` · ${tempLabel}` : ""}`;
        ctx.font = "600 10px 'JetBrains Mono', monospace";
        ctx.fillStyle = "#FDE68A";
        ctx.textAlign = dir > 0 ? "left" : "right";
        ctx.fillText(labelText, ex + dir * 28, ey - 5);
      }

      ctx.restore();
      if (!reduceMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(rafId);
  }, [location.latitude, location.longitude, location.name, tempLabel]);

  return (
    <div className="relative flex flex-col">
      <div className="flex items-center justify-between border-b border-[#18202C] pb-2 font-mono text-[11px] uppercase tracking-wider text-slate-400">
        <span className="flex items-center gap-2 text-sky-300">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          Holographic Earth
        </span>
        <span>Drag to Spin</span>
      </div>

      <canvas
        ref={canvasRef}
        aria-label={`Interactive 3D holographic globe focused on ${location.name}`}
        className="h-[340px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[380px]"
        onPointerDown={(e) => {
          dragRef.current.active = true;
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          dragRef.current.vx = 0;
          dragRef.current.vy = 0;
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          const dy = e.clientY - dragRef.current.lastY;
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          dragRef.current.vx = dx * 0.006;
          dragRef.current.vy = dy * 0.004;
          dragRef.current.yawOffset += dx * 0.008;
          dragRef.current.pitchOffset = Math.max(
            -0.9,
            Math.min(0.9, dragRef.current.pitchOffset + dy * 0.006),
          );
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
      />

      <div className="flex items-center justify-between border-t border-[#18202C] pt-2.5 font-mono text-[11px] text-slate-400">
        <span>
          {Math.abs(location.latitude).toFixed(2)}°{location.latitude >= 0 ? "N" : "S"}{" "}
          {Math.abs(location.longitude).toFixed(2)}°{location.longitude >= 0 ? "E" : "W"}
        </span>
        <span className="text-slate-300">64 AI Weather Runs</span>
      </div>
    </div>
  );
}
