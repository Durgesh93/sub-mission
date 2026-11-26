/* THE DIVER, AND THE BOARD IN THE CHILD'S HAND.
   =============================================

   The whole mission is played from a real micro:bit on the end of a USB
   cable. Tilt it and the diver swims; press A and they search whatever
   they are next to. Nothing on this page is clicked any more.

   WHY TILT AND NOT ARROW KEYS. A child who steers with the keyboard has
   learnt that a keyboard steers things, which they knew. A child who
   tilts a circuit board and watches a diver lean the same way has felt
   the accelerometer do its job - and that is the sensor this mission is
   secretly about, because Challenge 1's answer is a shake.

   WATER, NOT ICE. The diver accelerates while the board is tilted and
   coasts to a stop when it is level, because a diver in water does. A
   position that jumps a fixed step per tick was the first try: it was
   twitchy, impossible to park next to a small rock, and felt like a
   spreadsheet. Drag fixed it. */

import { SEA } from "./seabed.js";

export const REACH = 86;          // how close the diver must be to search

const SPEED = 520;                // pull of a full tilt, units per second squared
const DRAG = 2.6;                 // how fast it coasts to a stop
const TOP = 300;                  // fastest it will go

export function makeDiver() {
  return { x: SEA.w / 2, y: SEA.sand + 60, vx: 0, vy: 0, face: 1, kick: 0 };
}

/* One step. `held` is what the board says is tilted right now. */
export function swim(d, held, dt) {
  let ax = 0, ay = 0;
  if (held.L) ax -= 1;
  if (held.R) ax += 1;
  if (held.U) ay -= 1;
  if (held.D) ay += 1;
  /* a diagonal must not be faster than a straight line, which it is if
     both pulls are applied at full strength */
  const len = Math.hypot(ax, ay) || 1;
  d.vx += (ax / len) * SPEED * dt;
  d.vy += (ay / len) * SPEED * dt;

  const drag = Math.exp(-DRAG * dt);
  d.vx *= drag; d.vy *= drag;

  const sp = Math.hypot(d.vx, d.vy);
  if (sp > TOP) { d.vx = d.vx / sp * TOP; d.vy = d.vy / sp * TOP; }

  d.x += d.vx * dt; d.y += d.vy * dt;

  /* the walls of the picture, and the surface. The diver may swim up
     into the water but not off the top - the rescue ship is up there
     and reaching it is not this mission. */
  d.x = Math.max(26, Math.min(SEA.w - 26, d.x));
  d.y = Math.max(40, Math.min(SEA.h - 24, d.y));
  if (d.x <= 26 || d.x >= SEA.w - 26) d.vx = 0;
  if (d.y <= 40 || d.y >= SEA.h - 24) d.vy = 0;

  if (Math.abs(d.vx) > 8) d.face = d.vx > 0 ? 1 : -1;
  d.kick += sp * dt * 0.05;            // how hard the fins are working
  return d;
}

/* The nearest thing still worth searching, or nothing. Measured to the
   EDGE of each place and not its middle, so a long piece of seaweed is
   reachable anywhere along it - measuring to middles made the big rocks
   feel further away than the small ones, which is nonsense. */
export function nearest(d, places) {
  let best = null, bestD = Infinity;
  for (const p of places) {
    if (p.done) continue;
    const cx = Math.max(p.x, Math.min(d.x, p.x + p.w));
    const cy = Math.max(p.y, Math.min(d.y, p.y + p.h));
    const dist = Math.hypot(d.x - cx, d.y - cy);
    if (dist < bestD) { bestD = dist; best = p; }
  }
  return bestD <= REACH ? best : null;
}

/* ---- drawing ------------------------------------------------------- */
const NS = "http://www.w3.org/2000/svg";
const el = (n, a) => { const e = document.createElementNS(NS, n);
                       for (const k in a) e.setAttribute(k, a[k]); return e; };

export function drawDiver() {
  const g = el("g", { class: "diver" });
  const body = el("g", { class: "dbody" });
  body.append(el("ellipse", { cx: 0, cy: 0, rx: 17, ry: 12, fill: "#f0a24b" }));   // suit
  body.append(el("rect", { x: -22, y: -9, width: 9, height: 18, rx: 3, fill: "#9aa7b4" })); // tank
  const fin = el("path", { class: "fin", d: "M-24,-6 L-36,-14 L-33,0 L-36,14 L-24,6 Z",
                           fill: "#2f9e5f" });
  body.append(fin);
  // ARMS. Without them this is an orange blob with a fin: a fish with a
  // window in it. The front one reaches, which is also what A does.
  body.append(el("rect", { x: 2, y: -10, width: 7, height: 19, rx: 3, fill: "#e08f38",
                           transform: "rotate(-38 5 -8)" }));
  body.append(el("rect", { x: -2, y: 2, width: 7, height: 17, rx: 3, fill: "#e08f38",
                           transform: "rotate(26 1 4)" }));
  body.append(el("circle", { cx: 11, cy: -2, r: 10, fill: "#cfe9ff", opacity: "0.9" })); // helmet
  body.append(el("circle", { cx: 14, cy: -3, r: 3, fill: "#06283f" }));                   // eye
  g.append(body);
  return g;
}

/* Bigger than life, on purpose. Drawn to scale against a 1000-unit
   seabed the diver is about fourteen pixels across on a school laptop,
   which is a smudge. A child has to see which way they are facing and
   whether the fins are kicking, so the diver is drawn half again as
   large as the rocks deserve. */
const DIVER_SIZE = 1.6;

export function placeDiver(g, d) {
  const flip = d.face < 0 ? -DIVER_SIZE : DIVER_SIZE;
  g.setAttribute("transform",
    `translate(${d.x},${d.y}) scale(${flip},${DIVER_SIZE})`);
  const fin = g.querySelector(".fin");
  if (fin) fin.setAttribute("transform", `rotate(${Math.sin(d.kick) * 18})`);
}
