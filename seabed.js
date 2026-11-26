/* THE SEABED, AND THE THINGS A FISH CAN HIDE BEHIND.

   The paper version of this lesson says "print 7 fish and hide them
   round the room". This is that, drawn: a seabed of rocks, coral,
   seaweed, crates and portholes, seven of which have a fish behind
   them, SHUFFLED EVERY TIME so the child at the next desk cannot tell
   you where to click.

   WHY THE FISH SWIMS AWAY. If a found fish simply sat there, the screen
   would do the counting and the micro:bit would be decoration. It
   swims off in a couple of seconds, so the only record of how many
   there were is the one the child made themselves, by pressing A - and
   that is the entire point of the challenge. */

export const PLACES = [
  { kind: "rock",    w: 110, h: 72 },
  { kind: "rock",    w: 86,  h: 58 },
  { kind: "rock",    w: 128, h: 80 },
  { kind: "rock",    w: 72,  h: 50 },
  { kind: "coral",   w: 76,  h: 92 },
  { kind: "coral",   w: 64,  h: 78 },
  { kind: "coral",   w: 88,  h: 104 },
  { kind: "weed",    w: 52,  h: 112 },
  { kind: "weed",    w: 44,  h: 94 },
  { kind: "weed",    w: 60,  h: 126 },
  { kind: "crate",   w: 78,  h: 70 },
  { kind: "crate",   w: 66,  h: 60 },
  { kind: "barrel",  w: 56,  h: 84 },
  { kind: "barrel",  w: 50,  h: 76 },
  { kind: "chest",   w: 96,  h: 62 },
  { kind: "tyre",    w: 82,  h: 54 },
  { kind: "anchor",  w: 74,  h: 96 },
  { kind: "porthole",w: 68,  h: 68 }
];

/* how many fish are hidden - and therefore the second digit */
export const FISH = 7;

/* Fisher-Yates, so every arrangement is equally likely. Picking seven
   random indexes with a repeat check looks the same and is not. */
export function shuffle(list, rnd) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* THE SEABED IS ALWAYS THIS BIG, in its own numbers, and the SVG
   viewBox stretches it to whatever window the school laptop has. Laying
   out in pixels was the first try and it was wrong twice over: the
   things bunched up on a small screen, and every resize reshuffled a
   search a child was halfway through. */
export const SEA = { w: 1000, h: 700, sand: 300 };

/* Scatter the places over the sand without piling them on top of each
   other. Tries hard, then gives up and allows an overlap rather than
   looping for ever - a slightly crowded seabed is better than a frozen
   page. */
export function layout(rnd) {
  const out = [];
  for (const p of PLACES) {
    let best = null;
    for (let tries = 0; tries < 200; tries++) {
      const x = 24 + rnd() * (SEA.w - 48 - p.w);
      /* y is where its FEET are, so a tall weed and a flat tyre both
         stand on the sand instead of hovering over it */
      const feet = SEA.sand + 40 + rnd() * (SEA.h - SEA.sand - 70);
      const box = { x, y: feet - p.h, w: p.w, h: p.h };
      const clash = out.some(o => box.x < o.x + o.w + 16 && box.x + p.w + 16 > o.x &&
                                  box.y < o.y + o.h + 12 && box.y + p.h + 12 > o.y);
      if (!clash) { best = box; break; }
      if (!best) best = box;
    }
    out.push({ ...p, ...best });
  }
  /* back to front, so a thing lower down the picture - which reads as
     nearer - is drawn over the one behind it */
  out.sort((a, b) => (a.y + a.h) - (b.y + b.h));
  return out;
}

/* ---- the drawings ---------------------------------------------------

   Flat shapes in two or three colours. They have to read as "a thing
   you could hide a fish behind" at a glance on a school laptop, and
   nothing more - detail here would only make the clicking harder. */
const SVGNS = "http://www.w3.org/2000/svg";
const el = (n, a) => { const e = document.createElementNS(SVGNS, n);
                       for (const k in a) e.setAttribute(k, a[k]); return e; };

export function drawPlace(p) {
  const g = el("g", { class: "place", transform: `translate(${p.x},${p.y})` });
  const lid = el("g", { class: "lid" });
  const W = p.w, H = p.h;

  if (p.kind === "rock") {
    lid.append(el("path", { d: `M0,${H} L${W*0.12},${H*0.3} L${W*0.42},${H*0.05}
      L${W*0.72},${H*0.22} L${W},${H} Z`, fill: "#4a5b6b" }));
    lid.append(el("path", { d: `M${W*0.12},${H} L${W*0.3},${H*0.42} L${W*0.5},${H*0.6}
      L${W*0.55},${H} Z`, fill: "#5d7084", opacity: "0.7" }));
  } else if (p.kind === "coral") {
    lid.append(el("path", { d: `M${W*0.5},${H} L${W*0.5},${H*0.45}`, stroke: "#e06a8b",
      "stroke-width": W * 0.2, "stroke-linecap": "round", fill: "none" }));
    for (const [dx, dy] of [[-0.34, 0.1], [0.34, 0.06], [0, -0.1]]) {
      lid.append(el("circle", { cx: W * (0.5 + dx), cy: H * (0.3 + dy),
        r: W * 0.24, fill: "#f2849f" }));
    }
  } else if (p.kind === "weed") {
    for (const s of [-1, 1]) {
      lid.append(el("path", {
        d: `M${W*0.5},${H} Q${W*(0.5 + s*0.5)},${H*0.6} ${W*0.5},${H*0.25}
            Q${W*(0.5 - s*0.4)},${H*0.08} ${W*0.5},0`,
        stroke: "#2f9e5f", "stroke-width": W * 0.26, fill: "none", "stroke-linecap": "round" }));
    }
  } else if (p.kind === "crate") {
    lid.append(el("rect", { x: 0, y: 0, width: W, height: H, rx: 4, fill: "#8a6436" }));
    lid.append(el("path", { d: `M0,0 L${W},${H} M${W},0 L0,${H}`, stroke: "#6d4e28",
      "stroke-width": 6, fill: "none" }));
  } else if (p.kind === "barrel") {
    lid.append(el("rect", { x: 0, y: 0, width: W, height: H, rx: W * 0.35, fill: "#7a5230" }));
    lid.append(el("rect", { x: 0, y: H * 0.3, width: W, height: H * 0.12, fill: "#9d7042" }));
    lid.append(el("rect", { x: 0, y: H * 0.6, width: W, height: H * 0.12, fill: "#9d7042" }));
  } else if (p.kind === "chest") {
    lid.append(el("rect", { x: 0, y: H * 0.35, width: W, height: H * 0.65, rx: 4, fill: "#7b5a2e" }));
    lid.append(el("path", { d: `M0,${H*0.38} Q${W*0.5},${-H*0.12} ${W},${H*0.38} Z`, fill: "#96713c" }));
    lid.append(el("rect", { x: W * 0.42, y: H * 0.42, width: W * 0.16, height: H * 0.3, fill: "#ffc94d" }));
  } else if (p.kind === "tyre") {
    lid.append(el("ellipse", { cx: W / 2, cy: H / 2, rx: W / 2, ry: H / 2, fill: "#2b3038" }));
    lid.append(el("ellipse", { cx: W / 2, cy: H / 2, rx: W / 4, ry: H / 4, fill: "#0b3a5e" }));
  } else if (p.kind === "anchor") {
    lid.append(el("path", { d: `M${W*0.5},${H*0.1} L${W*0.5},${H*0.8}`, stroke: "#9aa7b4",
      "stroke-width": W * 0.16, "stroke-linecap": "round" }));
    lid.append(el("path", { d: `M${W*0.1},${H*0.6} Q${W*0.5},${H*1.05} ${W*0.9},${H*0.6}`,
      stroke: "#9aa7b4", "stroke-width": W * 0.16, fill: "none", "stroke-linecap": "round" }));
    lid.append(el("circle", { cx: W * 0.5, cy: H * 0.12, r: W * 0.16, fill: "none",
      stroke: "#9aa7b4", "stroke-width": W * 0.1 }));
  } else {                                           // porthole
    lid.append(el("circle", { cx: W / 2, cy: H / 2, r: W / 2, fill: "#5e6f80" }));
    lid.append(el("circle", { cx: W / 2, cy: H / 2, r: W * 0.33, fill: "#0a2a42" }));
  }

  g.append(lid);
  return g;
}

/* The fish that swims out. Drawn once and animated across the sea, then
   taken off the page - no trace left to count later. */
export function swimFish(svg, x, y, rnd) {
  const g = el("g", { class: "fish" });
  const dir = x < SEA.w / 2 ? 1 : -1;
  const tint = ["#ffb03a", "#4fc3f7", "#ff6f91", "#9ccc65", "#ffd54f"][Math.floor(rnd() * 5)];
  g.append(el("ellipse", { cx: 0, cy: 0, rx: 20, ry: 11, fill: tint }));
  g.append(el("path", { d: `M${-20 * dir},0 L${-33 * dir},-11 L${-33 * dir},11 Z`, fill: tint }));
  g.append(el("circle", { cx: 8 * dir, cy: -3, r: 2.6, fill: "#06283f" }));
  g.setAttribute("transform", `translate(${x},${y})`);

  svg.append(g);
  const away = x + dir * (SEA.w * 0.6);
  const rise = y - 70 - rnd() * 60;
  g.animate(
    [{ transform: `translate(${x}px,${y}px)`, opacity: 1 },
     { transform: `translate(${(x + away) / 2}px,${y - 30}px)`, opacity: 1, offset: 0.5 },
     { transform: `translate(${away}px,${rise}px)`, opacity: 0 }],
    { duration: 2600, easing: "ease-in-out" }
  ).onfinish = () => g.remove();
  return 2600;
}
