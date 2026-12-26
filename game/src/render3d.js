// Hand-written software 3D for Tidewarden: camera basis and projection, a painter-sorted
// polygon scene with directional sun shading, layered atmospheric fog, gradient sky with sun
// glow and drifting clouds, blob shadows, glowing route dots and floating landmark labels.
import { WORLD, CAMERA } from './config.js';
import { clamp, lerp, hashCoordinates } from './random.js';
import { skyColoursAt, sunPosition, lightLevelAt } from './weather.js';

export function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const shadeRgb = (rgb, f) => [rgb[0] * f, rgb[1] * f, rgb[2] * f];
export const mixRgb = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export class Camera {
  constructor() {
    this.eye = [0, 60, 340];
    this.target = [0, 20, 0];
    this.yaw = Math.PI;
    this.pitch = 0.42;
    this.distance = CAMERA.followDistance;
    this.focal = 600;
    this.width = 1280;
    this.height = 720;
  }
  follow(x, y, z, yaw, pitch, distance) {
    this.yaw = yaw; this.pitch = pitch; this.distance = distance;
    const back = [
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    ];
    this.target = [x + Math.sin(yaw) * CAMERA.lookAhead * 0.35, y + 4.2, z + Math.cos(yaw) * CAMERA.lookAhead * 0.35];
    this.eye = [
      x + back[0] * distance,
      y + 4.2 + back[1] * distance,
      z + back[2] * distance,
    ];
    this.buildBasis();
  }
  lookFromTo(eye, target) {
    this.eye = eye.slice();
    this.target = target.slice();
    this.buildBasis();
  }
  buildBasis() {
    let fx = this.target[0] - this.eye[0];
    let fy = this.target[1] - this.eye[1];
    let fz = this.target[2] - this.eye[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl; fy /= fl; fz /= fl;
    // Right = forward x world-up, then true up = right x forward.
    let rx = -fz, rz = fx;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl; rz /= rl;
    this.forward = [fx, fy, fz];
    this.right = [rx, 0, rz];
    this.up = [
      this.right[1] * fz - this.right[2] * fy,
      this.right[2] * fx - this.right[0] * fz,
      this.right[0] * fy - this.right[1] * fx,
    ];
    this.focal = (this.height / 2) / Math.tan(CAMERA.fieldOfView / 2);
  }
  toCameraSpace(x, y, z) {
    const dx = x - this.eye[0], dy = y - this.eye[1], dz = z - this.eye[2];
    return [
      dx * this.right[0] + dy * this.right[1] + dz * this.right[2],
      dx * this.up[0] + dy * this.up[1] + dz * this.up[2],
      dx * this.forward[0] + dy * this.forward[1] + dz * this.forward[2],
    ];
  }
  project(x, y, z) {
    const [cx, cy, cz] = this.toCameraSpace(x, y, z);
    if (cz < 1.5) return null;
    return {
      x: this.width / 2 + (cx / cz) * this.focal,
      y: this.height / 2 - (cy / cz) * this.focal,
      depth: cz,
      scale: this.focal / cz,
    };
  }
}

const NEAR = 2.2;
function clipNear(points) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (a[2] >= NEAR) out.push(a);
    if ((a[2] >= NEAR) !== (b[2] >= NEAR)) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]);
    }
  }
  return out;
}

export class Scene {
  constructor() {
    this.polys = [];
    this.labels = [];
    this.glows = [];
  }
  poly(points, rgb, options = {}) {
    this.polys.push({ points, rgb, alpha: options.alpha ?? 1, glow: !!options.glow, noFog: !!options.noFog, flat: !!options.flat });
  }
  quad(a, b, c, d, rgb, options) { this.poly([a, b, c, d], rgb, options); }
  tri(a, b, c, rgb, options) { this.poly([a, b, c], rgb, options); }

  // Axis-aligned or yaw-rotated box sitting on baseY; top and sides shaded by the sun.
  box(cx, baseY, cz, w, h, d, rgb, yaw = 0, options = {}) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const corner = (lx, ly, lz) => [cx + lx * cos + lz * sin, baseY + ly, cz - lx * sin + lz * cos];
    const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
    const faces = [
      { pts: [corner(x0, h, z0), corner(x1, h, z0), corner(x1, h, z1), corner(x0, h, z1)], n: [0, 1, 0] },
      { pts: [corner(x0, 0, z1), corner(x1, 0, z1), corner(x1, h, z1), corner(x0, h, z1)], n: [sin, 0, cos] },
      { pts: [corner(x1, 0, z0), corner(x0, 0, z0), corner(x0, h, z0), corner(x1, h, z0)], n: [-sin, 0, -cos] },
      { pts: [corner(x1, 0, z1), corner(x1, 0, z0), corner(x1, h, z0), corner(x1, h, z1)], n: [cos, 0, -sin] },
      { pts: [corner(x0, 0, z0), corner(x0, 0, z1), corner(x0, h, z1), corner(x0, h, z0)], n: [-cos, 0, sin] },
    ];
    for (const face of faces) this.poly(face.pts, rgb, { ...options, normal: face.n });
    // Store normals for the shading pass.
    for (let i = this.polys.length - faces.length; i < this.polys.length; i++) {
      this.polys[i].normal = faces[i - (this.polys.length - faces.length)].n;
    }
  }

  // Gabled roof prism: ridge along local x, eaves overhanging the walls below.
  roof(cx, baseY, cz, w, h, d, rgb, yaw = 0) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const p = (lx, ly, lz) => [cx + lx * cos + lz * sin, baseY + ly, cz - lx * sin + lz * cos];
    const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
    const slopeA = [p(x0, 0, z1), p(x1, 0, z1), p(x1, h, 0), p(x0, h, 0)];
    const slopeB = [p(x1, 0, z0), p(x0, 0, z0), p(x0, h, 0), p(x1, h, 0)];
    this.poly(slopeA, rgb, {}); this.polys[this.polys.length - 1].normal = [sin * 0.7, 0.7, cos * 0.7];
    this.poly(slopeB, rgb, {}); this.polys[this.polys.length - 1].normal = [-sin * 0.7, 0.7, -cos * 0.7];
    this.tri(p(x0, 0, z0), p(x0, 0, z1), p(x0, h, 0), shadeRgb(rgb, 0.82));
    this.tri(p(x1, 0, z1), p(x1, 0, z0), p(x1, h, 0), shadeRgb(rgb, 0.9));
  }

  cone(cx, baseY, cz, radius, height, rgb, segments = 8, tipOffset = 0) {
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const shade = 0.72 + 0.38 * Math.max(0, Math.cos(a0 + 2.2));
      this.tri(
        [cx + Math.cos(a0) * radius, baseY, cz + Math.sin(a0) * radius],
        [cx + Math.cos(a1) * radius, baseY, cz + Math.sin(a1) * radius],
        [cx + tipOffset, baseY + height, cz],
        shadeRgb(rgb, shade),
      );
    }
  }

  cylinder(cx, baseY, cz, radius, height, rgb, segments = 9, topRgb = null) {
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const shade = 0.68 + 0.42 * Math.max(0, Math.cos(a0 + 2.2));
      this.quad(
        [cx + Math.cos(a0) * radius, baseY, cz + Math.sin(a0) * radius],
        [cx + Math.cos(a1) * radius, baseY, cz + Math.sin(a1) * radius],
        [cx + Math.cos(a1) * radius, baseY + height, cz + Math.sin(a1) * radius],
        [cx + Math.cos(a0) * radius, baseY + height, cz + Math.sin(a0) * radius],
        shadeRgb(rgb, shade),
      );
    }
    const cap = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      cap.push([cx + Math.cos(a) * radius, baseY + height, cz + Math.sin(a) * radius]);
    }
    this.poly(cap, topRgb || shadeRgb(rgb, 1.08));
  }

  sphere(cx, cy, cz, radius, rgb, squash = 1) {
    const bands = 4, segments = 8;
    for (let b = 0; b < bands; b++) {
      const phi0 = (b / bands) * Math.PI;
      const phi1 = ((b + 1) / bands) * Math.PI;
      for (let i = 0; i < segments; i++) {
        const a0 = (i / segments) * Math.PI * 2;
        const a1 = ((i + 1) / segments) * Math.PI * 2;
        const pt = (phi, a) => [
          cx + Math.sin(phi) * Math.cos(a) * radius,
          cy + Math.cos(phi) * radius * squash,
          cz + Math.sin(phi) * Math.sin(a) * radius,
        ];
        const shade = 0.66 + 0.44 * Math.max(0, Math.cos(a0 + 2.2)) * Math.sin(phi0 + 0.4);
        this.quad(pt(phi0, a0), pt(phi0, a1), pt(phi1, a1), pt(phi1, a0), shadeRgb(rgb, shade));
      }
    }
  }

  disc(cx, y, cz, radius, rgb, options = {}, segments = 12) {
    const pts = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius]);
    }
    this.poly(pts, rgb, options);
  }

  blobShadow(x, y, z, radius, strength = 0.34) {
    this.disc(x + radius * 0.55, y + 0.18, z + radius * 0.2, radius, [24, 30, 26], { alpha: strength }, 10);
  }

  label(x, y, z, text, options = {}) {
    this.labels.push({ x, y, z, text, size: options.size || 15, colour: options.colour || '#fff7e0', maxDepth: options.maxDepth || 760 });
  }

  glow(x, y, z, radius, rgba) {
    this.glows.push({ x, y, z, radius, rgba });
  }

  flush(ctx, camera, hour, weatherFogScale = 1) {
    const sky = skyColoursAt(hour);
    const light = lightLevelAt(hour);
    const sun = sunPosition(hour);
    const sunDir = [
      Math.sin(sun.azimuth) * 0.8,
      Math.max(0.12, sun.elevation),
      Math.cos(sun.azimuth) * 0.45,
    ];
    const fogNear = WORLD.fogNear * weatherFogScale;
    const fogFar = WORLD.fogFar * weatherFogScale;
    const drawable = [];
    for (const poly of this.polys) {
      const camPts = poly.points.map((p) => camera.toCameraSpace(p[0], p[1], p[2]));
      let depth = 0;
      for (const p of camPts) depth += p[2];
      depth /= camPts.length;
      if (depth > fogFar + 260) continue;
      const clipped = clipNear(camPts);
      if (clipped.length < 3) continue;
      let rgb = poly.rgb;
      if (poly.normal && !poly.flat) {
        const n = poly.normal;
        const facing = clamp(n[0] * sunDir[0] + n[1] * sunDir[1] + n[2] * sunDir[2], -0.4, 1);
        rgb = shadeRgb(rgb, (0.52 + facing * 0.62) * light + 0.08);
      } else if (!poly.glow) {
        rgb = shadeRgb(rgb, 0.46 + light * 0.72);
      }
      if (!poly.noFog) {
        const fogT = clamp((depth - fogNear) / (fogFar - fogNear), 0, 1);
        rgb = mixRgb(rgb, sky.fog, fogT * fogT * 0.82);
      }
      drawable.push({ clipped, depth, rgb, alpha: poly.alpha, glow: poly.glow });
    }
    drawable.sort((a, b) => b.depth - a.depth);
    for (const item of drawable) {
      const [r, g, b] = item.rgb;
      ctx.globalAlpha = item.alpha;
      ctx.globalCompositeOperation = item.glow ? 'lighter' : 'source-over';
      ctx.fillStyle = `rgb(${clamp(r, 0, 255) | 0},${clamp(g, 0, 255) | 0},${clamp(b, 0, 255) | 0})`;
      ctx.beginPath();
      for (let i = 0; i < item.clipped.length; i++) {
        const [cx, cy, cz] = item.clipped[i];
        const sx = camera.width / 2 + (cx / cz) * camera.focal;
        const sy = camera.height / 2 - (cy / cz) * camera.focal;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // Soft additive glows: lamps, lava, crystals, fireflies, quest beacons.
    for (const glow of this.glows) {
      const p = camera.project(glow.x, glow.y, glow.z);
      if (!p || p.depth > 560) continue;
      const radius = glow.radius * p.scale;
      if (radius < 1) continue;
      const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
      gradient.addColorStop(0, glow.rgba);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // Floating landmark labels, fading with distance, so the horizon reads at a glance.
    ctx.textAlign = 'center';
    for (const label of this.labels) {
      const p = camera.project(label.x, label.y, label.z);
      if (!p || p.depth > label.maxDepth || p.depth < 26) continue;
      const alpha = clamp(1.25 - p.depth / label.maxDepth, 0.25, 0.95);
      const size = clamp(label.size * Math.min(1.15, 190 / p.depth), 10, 19);
      ctx.font = `600 ${size}px Georgia, serif`;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(30,26,40,0.55)';
      const w = ctx.measureText(label.text).width + 16;
      ctx.beginPath();
      ctx.roundRect(p.x - w / 2, p.y - size - 7, w, size + 11, 7);
      ctx.fill();
      ctx.fillStyle = label.colour;
      ctx.fillText(label.text, p.x, p.y - 1);
      ctx.beginPath();
      ctx.arc(p.x, p.y + 7, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd94d';
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.polys.length = 0;
    this.labels.length = 0;
    this.glows.length = 0;
  }
}

// Gradient sky, sun disc with halo, moon, stars, drifting cloud banks and the rainbow.
export function paintSky(ctx, camera, hour, time, weather) {
  const sky = skyColoursAt(hour);
  const gradient = ctx.createLinearGradient(0, 0, 0, camera.height);
  gradient.addColorStop(0, sky.zenith);
  gradient.addColorStop(0.52, sky.mid);
  gradient.addColorStop(0.78, sky.horizon);
  gradient.addColorStop(1, sky.horizon);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, camera.width, camera.height);

  const sun = sunPosition(hour);
  const sunDir = [
    -Math.sin(sun.azimuth) * Math.cos(Math.asin(clamp(sun.elevation, -1, 1))),
    sun.elevation,
    Math.cos(sun.azimuth) * 0.72,
  ];
  const sunPoint = camera.project(
    camera.eye[0] + sunDir[0] * 900,
    camera.eye[1] + sunDir[1] * 900,
    camera.eye[2] + sunDir[2] * 900,
  );
  if (sunPoint && sun.elevation > -0.12) {
    const halo = ctx.createRadialGradient(sunPoint.x, sunPoint.y, 0, sunPoint.x, sunPoint.y, 205);
    halo.addColorStop(0, `rgba(255,214,130,${0.5 * sky.day + 0.14})`);
    halo.addColorStop(0.35, `rgba(255,170,90,${0.34 * sky.golden + 0.08})`);
    halo.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunPoint.x - 215, sunPoint.y - 215, 430, 430);
    ctx.beginPath();
    ctx.arc(sunPoint.x, sunPoint.y, 30 + sky.golden * 13, 0, Math.PI * 2);
    ctx.fillStyle = sky.golden > 0.4 ? '#ffdf9e' : '#fff6d8';
    ctx.fill();
  }
  if (sky.day < 0.45) {
    // Stars and a crescent moon fade in as the light leaves.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const sx = hashCoordinates(i, 3, 31) * camera.width;
      const sy = hashCoordinates(i, 7, 37) * camera.height * 0.55;
      ctx.globalAlpha = (0.45 - sky.day) * (0.4 + hashCoordinates(i, 11, 41) * 0.6);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    const moonX = camera.width * 0.78, moonY = camera.height * 0.16;
    ctx.beginPath(); ctx.arc(moonX, moonY, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#eef2ff'; ctx.fill();
    ctx.beginPath(); ctx.arc(moonX + 11, moonY - 5, 20, 0, Math.PI * 2);
    ctx.fillStyle = sky.zenith; ctx.fill();
  }
  if (weather === 'rainbow') {
    const bands = ['rgba(255,90,90,0.4)', 'rgba(255,170,60,0.4)', 'rgba(255,230,90,0.4)', 'rgba(110,220,120,0.38)', 'rgba(80,160,255,0.38)', 'rgba(170,110,255,0.36)'];
    bands.forEach((colour, i) => {
      ctx.beginPath();
      ctx.arc(camera.width * 0.52, camera.height * 0.86, 470 - i * 15, Math.PI, Math.PI * 2);
      ctx.strokeStyle = colour;
      ctx.lineWidth = 14;
      ctx.stroke();
    });
  }
  // Cloud banks: layered ellipses pinned to the sky dome, tinted by the hour.
  const cloudTint = sky.golden > 0.35 ? 'rgba(255,205,170,' : sky.day < 0.4 ? 'rgba(90,105,140,' : 'rgba(255,255,255,';
  for (let i = 0; i < 17; i++) {
    const angle = hashCoordinates(i, 21, 53) * Math.PI * 2 + time * 0.0022 * (1 + (i % 3) * 0.4);
    const dist = 760 + hashCoordinates(i, 23, 59) * 260;
    const cx = camera.eye[0] + Math.sin(angle) * dist;
    const cz = camera.eye[2] + Math.cos(angle) * dist;
    const cy = camera.eye[1] + 215 + hashCoordinates(i, 29, 61) * 210;
    const p = camera.project(cx, cy, cz);
    if (!p) continue;
    const w = (42 + hashCoordinates(i, 31, 67) * 64) * p.scale * 2.4;
    const hgt = w * 0.24;
    for (let puff = 0; puff < 4; puff++) {
      const ox = (puff - 1.5) * w * 0.26;
      const oy = Math.sin(puff * 2.1 + i) * hgt * 0.35;
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, w * (0.34 - puff * 0.03), hgt * (1 - puff * 0.12), 0, 0, Math.PI * 2);
      ctx.fillStyle = `${cloudTint}${weather === 'storm' ? 0.4 : 0.13})`;
      ctx.fill();
    }
    // Warm underlit belly at golden hour.
    if (sky.golden > 0.3) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + hgt * 0.55, w * 0.42, hgt * 0.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,150,90,${0.22 * sky.golden})`;
      ctx.fill();
    }
  }
}
