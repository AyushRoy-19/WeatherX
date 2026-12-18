"use client";

import { useEffect, useRef } from "react";
import type { LocationMatch } from "@/lib/types";

interface HologramGlobeProps {
  location: LocationMatch;
  memberCount?: number;
  spreadC?: number | null;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function latLonToVec3(latDeg: number, lonDeg: number): Vec3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    x: Math.cos(lat) * Math.sin(lon),
    y: Math.sin(lat),
    z: Math.cos(lat) * Math.cos(lon),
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

export function HologramGlobe({
  location,
  memberCount = 64,
  spreadC,
}: HologramGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; yawOffset: number }>({
    active: false,
    lastX: 0,
    yawOffset: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let currentYaw = (-location.longitude * Math.PI) / 180;
    let currentPitch = (location.latitude * Math.PI) / 180 * 0.65;
    let phase = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(240, rect.width);
      const h = Math.max(220, rect.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.37;

      const targetYaw = (-location.longitude * Math.PI) / 180 + dragRef.current.yawOffset;
      const targetPitch = Math.max(-0.85, Math.min(0.85, (location.latitude * Math.PI) / 180 * 0.65));

      currentYaw += (targetYaw - currentYaw) * 0.08;
      currentPitch += (targetPitch - currentPitch) * 0.08;
      if (!reduceMotion) {
        phase += 0.018;
        if (!dragRef.current.active) {
          dragRef.current.yawOffset += 0.0022;
        }
      }

      // Outer azimuthal HUD ring
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.16, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const inner = radius * 1.12;
        const outer = i % 6 === 0 ? radius * 1.2 : radius * 1.15;
        ctx.strokeStyle = i % 6 === 0 ? "rgba(56, 189, 248, 0.55)" : "rgba(56, 189, 248, 0.2)";
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
        ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
        ctx.stroke();
      }

      // Holographic sphere aura
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.25,
        cy - radius * 0.25,
        radius * 0.1,
        cx,
        cy,
        radius,
      );
      sphereGrad.addColorStop(0, "rgba(56, 189, 248, 0.16)");
      sphereGrad.addColorStop(0.75, "rgba(14, 116, 144, 0.08)");
      sphereGrad.addColorStop(1, "rgba(6, 10, 16, 0.0)");
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Latitude parallels
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 6) {
          const p = rotatePoint(latLonToVec3(lat, lon), currentYaw, currentPitch);
          if (p.z > -0.05) {
            const sx = cx + p.x * radius;
            const sy = cy - p.y * radius;
            if (!started) {
              ctx.moveTo(sx, sy);
              started = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            started = false;
          }
        }
        ctx.strokeStyle =
          lat === 0 ? "rgba(56, 189, 248, 0.34)" : "rgba(56, 189, 248, 0.14)";
        ctx.lineWidth = lat === 0 ? 1.1 : 0.75;
        ctx.stroke();
      }

      // Longitude meridians (icosahedral-inspired mesh density)
      for (let lon = -180; lon < 180; lon += 24) {
        ctx.beginPath();
        let started = false;
        for (let lat = -84; lat <= 84; lat += 6) {
          const p = rotatePoint(latLonToVec3(lat, lon), currentYaw, currentPitch);
          if (p.z > -0.05) {
            const sx = cx + p.x * radius;
            const sy = cy - p.y * radius;
            if (!started) {
              ctx.moveTo(sx, sy);
              started = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            started = false;
          }
        }
        ctx.strokeStyle = "rgba(56, 189, 248, 0.13)";
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }

      // Animated atmospheric jet-stream arc
      ctx.beginPath();
      let arcOpen = false;
      for (let i = 0; i <= 40; i++) {
        const lon = -180 + i * 9;
        const lat = 28 * Math.sin((lon * Math.PI) / 180 + phase * 0.7) + 12;
        const p = rotatePoint(latLonToVec3(lat, lon), currentYaw, currentPitch);
        if (p.z > 0.05) {
          const sx = cx + p.x * radius;
          const sy = cy - p.y * radius;
          if (!arcOpen) {
            ctx.moveTo(sx, sy);
            arcOpen = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        } else {
          arcOpen = false;
        }
      }
      ctx.strokeStyle = "rgba(52, 211, 153, 0.48)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Target station reticle
      const station = rotatePoint(
        latLonToVec3(location.latitude, location.longitude),
        currentYaw,
        currentPitch,
      );
      if (station.z > -0.1) {
        const sx = cx + station.x * radius;
        const sy = cy - station.y * radius;
        const pulse = reduceMotion ? 10 : 7 + ((phase * 14) % 14);
        const alpha = reduceMotion ? 0.5 : Math.max(0, 1 - (pulse - 7) / 14);

        ctx.strokeStyle = `rgba(245, 158, 11, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(sx, sy, pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#F59E0B";
        ctx.beginPath();
        ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // HUD target crosshairs
        ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - 12, sy);
        ctx.lineTo(sx - 6, sy);
        ctx.moveTo(sx + 6, sy);
        ctx.lineTo(sx + 12, sy);
        ctx.moveTo(sx, sy - 12);
        ctx.lineTo(sx, sy - 6);
        ctx.moveTo(sx, sy + 6);
        ctx.lineTo(sx, sy + 12);
        ctx.stroke();
      }

      // Rim outline
      ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
      if (!reduceMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(rafId);
  }, [location.latitude, location.longitude]);

  return (
    <div className="holo-panel holo-viewport flex h-full min-h-[250px] flex-col justify-between p-4">
      <div className="relative z-10 flex items-center justify-between font-mono text-[11px] text-sky-300/90">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          STATION LOCK · 0.25° MESH
        </span>
        <span className="text-slate-400">DRAG TO ORBIT</span>
      </div>

      <canvas
        ref={canvasRef}
        aria-label={`Interactive holographic globe centered on ${location.name}`}
        className="relative z-10 my-1 h-48 w-full cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragRef.current.active = true;
          dragRef.current.lastX = e.clientX;
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          dragRef.current.lastX = e.clientX;
          dragRef.current.yawOffset += dx * 0.008;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          dragRef.current.active = false;
        }}
      />

      <div className="relative z-10 flex items-center justify-between border-t border-sky-500/15 pt-2.5 font-mono text-[11px] text-slate-300">
        <span>
          {Math.abs(location.latitude).toFixed(2)}°{location.latitude >= 0 ? "N" : "S"}{" "}
          {Math.abs(location.longitude).toFixed(2)}°{location.longitude >= 0 ? "E" : "W"}
        </span>
        <span className="text-sky-300">
          {memberCount} MEMBERS{spreadC !== null && spreadC !== undefined ? ` · σ ±${spreadC.toFixed(1)}°` : ""}
        </span>
      </div>
    </div>
  );
}
