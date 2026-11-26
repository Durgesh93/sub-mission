/* THE FOUR SCENES.
   ================

   One drawn world per chapter, so the mission reads as a story rather
   than as four exercises with a code box under each. A nine-year-old
   who can see the captain's lamp still swinging in a flooded room wants
   to know what happened to him; a worksheet asking for digit 1 does not
   get that for free.

   EVERYTHING HERE IS DRAWN, NOT PHOTOGRAPHED. Partly because a drawing
   loads instantly on school wifi and a photograph does not, and partly
   because a drawing can be wrong in the right way: the fish are bigger
   than life, the submarine is small enough to see all of, and the
   rescue ship's radio waves are visible, which in the real world they
   are not.

   ALL FOUR USE ONE COORDINATE SYSTEM, 1000 wide by 700 tall, with the
   seabed at y=300 in the ocean scene. The SVG viewBox scales that to
   whatever the laptop or projector gives us, so nothing has to be laid
   out twice and a resize never moves anything relative to anything
   else. Rebuilding a scene on resize would restart an animation in the
   middle of a lesson, which is exactly when it would be noticed.

   MOTION LIVES IN THE STYLESHEET, not here. These functions draw a
   still picture and hand out class names; style.css makes the lamp
   swing, the bubbles rise and the radio rings spread. Keeping it there
   means the whole scene stops moving when a child turns on "reduce
   motion", without a line of JavaScript knowing about it. */

export const VIEW = { w: 1000, h: 700 };

const NS = "http://www.w3.org/2000/svg";

/* A shorthand for building SVG. Without it this file is three hundred
   lines of createElementNS and nobody reads it twice. */
export function el(tag, attrs = {}, kids = []) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, v);
  }
  for (const k of [].concat(kids)) if (k) n.append(k);
  return n;
}

export function stage(cls) {
  const svg = el("svg", {
    viewBox: `0 0 ${VIEW.w} ${VIEW.h}`,
    preserveAspectRatio: "xMidYMid meet",
    class: "scene " + cls
  });
  return svg;
}

/* Bubbles. Used by three of the four scenes, because a still picture of
   water does not look like water - the eye wants something rising. */
function bubbles(x0, x1, count, seed = 1) {
  const g = el("g", { class: "bubbles" });
  let s = seed;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < count; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const r = 3 + rnd() * 7;
    const b = el("circle", { cx: x, cy: VIEW.h + 20, r, class: "bub" });
    b.style.animationDelay = (rnd() * 6).toFixed(2) + "s";
    b.style.animationDuration = (5 + rnd() * 5).toFixed(2) + "s";
    g.append(b);
  }
  return g;
}

/* THE DIVER - the child, drawn the same way everywhere they appear.

   Upright, treading water, four limbs at angles. The first version
   drew them swimming flat, body and fin and helmet all on one line,
   and at the size this appears on a classroom screen that is a fish
   with a window in it. Stood up with a head above the shoulders they
   are a person, which matters: it is a person who catches the fish, a
   person who hears the ship and a person who opens the hatch.

   Returns the figure only. The caller puts it inside a group that
   carries the position, because a CSS animation on this one would
   replace a transform attribute and throw it into the corner. */
export function diver() {
  const g = el("g");
  const SUIT = "#f0a24b", SUITD = "#d4842f", FIN = "#2f9e5f";
  g.append(el("path", { d: "M -26 56 L -44 50 L -40 64 L -22 66 Z", fill: FIN }));
  g.append(el("path", { d: "M 26 56 L 44 50 L 40 64 L 22 66 Z", fill: FIN }));
  g.append(el("rect", { x: -24, y: 18, width: 15, height: 42, rx: 7, fill: SUITD }));
  g.append(el("rect", { x: 9, y: 18, width: 15, height: 42, rx: 7, fill: SUIT }));
  g.append(el("rect", { x: -30, y: -26, width: 13, height: 40, rx: 6, fill: SUITD,
                        transform: "rotate(26 -24 -22)" }));       // far arm, out
  g.append(el("rect", { x: 17, y: -30, width: 13, height: 40, rx: 6, fill: SUIT,
                        transform: "rotate(-30 23 -26)" }));       // near arm, raised
  g.append(el("rect", { x: -26, y: -34, width: 10, height: 44, rx: 5, fill: "#9aa7b4" }));
  g.append(el("rect", { x: -19, y: -28, width: 38, height: 50, rx: 14, fill: SUIT }));
  g.append(el("rect", { x: -19, y: 10, width: 38, height: 8, rx: 4, fill: "#6c4f2a" }));
  g.append(el("circle", { cx: 2, cy: -46, r: 18, fill: "#cfe9ff", opacity: ".92" }));
  g.append(el("path", { d: "M -12 -54 a 18 18 0 0 1 28 -4 l -6 4 a 12 12 0 0 0 -18 3 z",
                        fill: "#8fc4e8", opacity: ".85" }));
  g.append(el("circle", { cx: 8, cy: -50, r: 4, fill: "#06283f" }));
  return g;
}

/* ===================================================== 1. THE CAPTAIN

   OUTSIDE the submarine, in open water. This was a dry room with a
   swinging lamp and the captain sitting at a table, and it told the
   wrong story twice over: it put the child inside a room when every
   other chapter has them out in the sea, and it put the captain
   somewhere safe when the reason his micro:bit is lying out here is
   that he was not.

   He is still drawn pale and half-transparent, because he is a memory
   of the man who wrote the log, not somebody waiting to be rescued.
   Children ask about that every time, which is the point - the
   question is the hook into the story.

   The micro:bit is the brightest thing in the picture and the only
   thing with a halo, so a child scanning for "where do I look" lands
   on it without being told. */
export function captainScene() {
  const svg = stage("sc-captain");

  svg.append(
    el("defs", {}, [
      el("radialGradient", { id: "lamplight", cx: "50%", cy: "50%", r: "60%" }, [
        el("stop", { offset: "0%", "stop-color": "#ffd98a", "stop-opacity": ".45" }),
        el("stop", { offset: "100%", "stop-color": "#ffd98a", "stop-opacity": "0" })
      ]),
      el("linearGradient", { id: "deepwater", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        el("stop", { offset: "0%", "stop-color": "#0d3550" }),
        el("stop", { offset: "100%", "stop-color": "#04121f" })
      ])
    ])
  );

  // the water, and the sea bed it is all resting on
  svg.append(el("rect", { x: 0, y: 0, width: VIEW.w, height: VIEW.h, fill: "url(#deepwater)" }));
  svg.append(el("path", {
    d: `M 0 ${VIEW.h} L 0 604 Q 260 566 540 598 Q 800 628 1000 584 L 1000 ${VIEW.h} Z`,
    class: "sand"
  }));

  /* THE SUBMARINE, wedged on the bottom and running off the left edge.
     It is far too big for the frame, which is the point: it is the
     thing they are stuck inside, so it takes a third of the picture. */
  const sub = el("g", { transform: "translate(-70,474)" });
  sub.append(el("ellipse", { cx: 180, cy: 0, rx: 330, ry: 108, class: "sub" }));
  sub.append(el("rect", { x: 104, y: -152, width: 128, height: 66, rx: 14, class: "sub" }));
  sub.append(el("rect", { x: 162, y: -196, width: 10, height: 50, class: "sub" }));
  sub.append(el("path", { d: "M 500 -36 L 540 -58 L 540 34 L 500 14 Z", class: "sub" }));
  for (const cx of [20, 120, 220, 320]) {
    sub.append(el("circle", { cx, cy: -6, r: 23, class: "portglass" }));
    sub.append(el("circle", { cx, cy: -6, r: 23, class: "portring" }));
  }
  // the hatch they come back to in chapter 4, shut
  sub.append(el("circle", { cx: 420, cy: -56, r: 34, class: "portring" }));
  svg.append(sub);

  /* The captain's lamp, drifting with him - the one warm thing down
     here and the reason anything in this picture is lit.

     TWO groups, and that is not an accident: a CSS transform REPLACES
     an element's transform attribute rather than adding to it, so a
     group positioned by an attribute and animated by a keyframe loses
     its position the instant the animation starts. The outer group
     holds the place, the inner one does the drifting. */
  const lampAt = el("g", { transform: "translate(596,176)" });
  const lamp = el("g", { class: "lamp-sway" });
  lamp.append(el("line", { x1: 0, y1: -40, x2: 0, y2: 22, class: "lampwire" }));
  lamp.append(el("path", { d: "M -30 22 L 30 22 L 18 58 L -18 58 Z", class: "lampshade" }));
  lamp.append(el("circle", { cx: 0, cy: 60, r: 9, class: "lampbulb" }));
  lamp.append(el("ellipse", { cx: 0, cy: 230, rx: 300, ry: 250, fill: "url(#lamplight)" }));
  lampAt.append(lamp);
  svg.append(lampAt);

  /* THE CAPTAIN, floating. Tipped over a little, arms loose and lifted,
     the way anything is in water. */
  const cap = el("g", { class: "captain", transform: "translate(566,352) rotate(-10)" });
  cap.append(el("ellipse", { cx: 0, cy: 102, rx: 62, ry: 84, class: "coat" }));
  cap.append(el("rect", { x: -78, y: 58, width: 22, height: 88, rx: 11, class: "coat",
                          transform: "rotate(-26 -67 64)" }));
  cap.append(el("rect", { x: 56, y: 58, width: 22, height: 88, rx: 11, class: "coat",
                          transform: "rotate(24 67 64)" }));
  cap.append(el("circle", { cx: 0, cy: 0, r: 42, class: "face" }));
  cap.append(el("path", { d: "M -38 16 q 38 52 76 0 q -8 42 -38 42 q -30 0 -38 -42 z", class: "beard" }));
  cap.append(el("circle", { cx: -15, cy: -8, r: 5, class: "eye" }));
  cap.append(el("circle", { cx: 15, cy: -8, r: 5, class: "eye" }));
  cap.append(el("path", { d: "M -48 -34 q 48 -34 96 0 z", class: "cap" }));
  cap.append(el("rect", { x: -54, y: -40, width: 108, height: 13, rx: 7, class: "cap" }));
  cap.append(el("rect", { x: -60, y: -29, width: 120, height: 8, rx: 4, class: "peak" }));
  cap.append(el("circle", { cx: 0, cy: -34, r: 6, class: "badge" }));
  svg.append(cap);

  /* The log, open, drifting just out of his hands with a page lifting
     in the current. */
  const book = el("g", { transform: "translate(742,462) rotate(8)" });
  book.append(el("path", { d: "M -98 52 L -98 4 Q 0 -16 98 4 L 98 52 Q 0 34 -98 52 Z", class: "bookcover" }));
  book.append(el("path", { d: "M -90 46 L -90 8 Q -45 -3 -4 6 L -4 48 Q -45 39 -90 46 Z", class: "page" }));
  book.append(el("path", { d: "M 90 46 L 90 8 Q 45 -3 4 6 L 4 48 Q 45 39 90 46 Z", class: "page" }));
  book.append(el("path", { d: "M -86 39 L -86 10 Q -45 1 -8 10 L -8 39 Q -45 32 -86 39 Z", class: "page flutter" }));
  for (let i = 0; i < 4; i++) {
    book.append(el("line", { x1: -80, y1: 15 + i * 7, x2: -16, y2: 11 + i * 7, class: "writing" }));
    book.append(el("line", { x1: 16, y1: 11 + i * 7, x2: 80, y2: 15 + i * 7, class: "writing" }));
  }
  svg.append(book);

  /* The micro:bit, hanging in the water above the log where it slipped
     out of his pocket. The halo is the only "look here" this scene
     has, and it is enough. */
  const mb = el("g", { class: "tablembit", transform: "translate(762,338)" });
  mb.append(el("circle", { r: 72, class: "halo" }));
  mb.append(el("rect", { x: -54, y: -34, width: 108, height: 68, rx: 9, class: "mbbody" }));
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 5; x++)
      mb.append(el("rect", { x: -26 + x * 11, y: -22 + y * 9, width: 6, height: 5, rx: 1, class: "mbled" }));
  mb.append(el("circle", { cx: -42, cy: 22, r: 7, class: "mbbtn" }));
  mb.append(el("circle", { cx: 42, cy: 22, r: 7, class: "mbbtn" }));
  svg.append(mb);

  svg.append(bubbles(520, 960, 14, 7));
  return svg;
}

/* ======================================================== 2. THE OCEAN

   Open water outside the wreck. This is the only scene the child steers
   a swimmer around in, so it is the only one that is mostly empty: the
   hiding places and the fish are added by the game, and the scene
   itself is just the water, the light from above, and the sand.

   The sand sits at y = 300 of 700. That number is shared with
   seabed.js, which places everything by its FEET so that a tall weed
   and a flat tyre both stand ON the sand rather than hovering over it.
   Getting that wrong was worth an afternoon: everything floated. */
export function oceanScene(sand) {
  const svg = stage("sc-ocean");

  svg.append(
    el("defs", {}, [
      el("linearGradient", { id: "water", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        el("stop", { offset: "0%", "stop-color": "#1f6f9c" }),
        el("stop", { offset: "60%", "stop-color": "#0d4a6e" }),
        el("stop", { offset: "100%", "stop-color": "#07283d" })
      ])
    ])
  );

  svg.append(el("rect", { x: 0, y: 0, width: VIEW.w, height: VIEW.h, class: "waterfill" }));

  /* Shafts of sunlight. Three of them, tilted, very faint - they give
     the water a top and a bottom, which a flat blue rectangle does not,
     and they are what makes the scene read as "under" rather than "in
     front of". */
  for (const [x, w, d] of [[140, 90, 0], [430, 130, 1.7], [760, 70, 3.1]]) {
    const s = el("path", {
      d: `M ${x} 0 L ${x + w} 0 L ${x + w + 70} ${sand} L ${x + 40} ${sand} Z`,
      class: "sunshaft"
    });
    s.style.animationDelay = d + "s";
    svg.append(s);
  }

  svg.append(el("rect", { x: 0, y: sand, width: VIEW.w, height: VIEW.h - sand, class: "sand" }));
  svg.append(el("path", {
    d: `M 0 ${sand} Q 120 ${sand - 16} 250 ${sand} T 520 ${sand} T 800 ${sand} T 1000 ${sand} L 1000 ${sand + 20} L 0 ${sand + 20} Z`,
    class: "sandtop"
  }));

  svg.append(bubbles(40, 960, 10, 3));

  /* A layer for the game to drop hiding places, fish and the swimmer
     into, so it can clear them without touching the scenery. */
  const world = el("g", { class: "world" });
  svg.append(world);
  return { svg, world };
}

/* =================================================== 3. THE RESCUE SHIP

   The surface, seen from below and above at once: the ship on the waves
   at the top, the long dark drop, and the submarine as a small shape on
   the bottom. The whole point of the picture is the distance - the help
   is RIGHT THERE and still a very long way off.

   The radio rings are the thing to watch. They leave the mast, spread,
   fade, and another follows: a beep you can see. They repeat for ever
   and deliberately do not stop when the chapter is solved, because the
   real ship at the front of the classroom does not stop either. */
export function shipScene() {
  const svg = stage("sc-ship");

  svg.append(
    el("defs", {}, [
      el("linearGradient", { id: "deep", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        el("stop", { offset: "0%", "stop-color": "#2a86b5" }),
        el("stop", { offset: "45%", "stop-color": "#0d4a6e" }),
        el("stop", { offset: "100%", "stop-color": "#04121e" })
      ]),
      el("linearGradient", { id: "sky", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        el("stop", { offset: "0%", "stop-color": "#17304a" }),
        el("stop", { offset: "100%", "stop-color": "#3d6b8c" })
      ])
    ])
  );

  const SEA_Y = 210;
  svg.append(el("rect", { x: 0, y: 0, width: VIEW.w, height: SEA_Y, fill: "url(#sky)" }));
  svg.append(el("rect", { x: 0, y: SEA_Y, width: VIEW.w, height: VIEW.h - SEA_Y, fill: "url(#deep)" }));

  // a moon, so the sky is not an empty band
  svg.append(el("circle", { cx: 150, cy: 70, r: 30, class: "moon" }));

  /* THE SHIP, in a group that rocks. Everything on board - mast, dish,
     lamp, hull - rocks with it, because a mast that stayed upright over
     a rolling hull is the kind of wrong a child spots immediately. */
  const shipAt = el("g", { transform: `translate(500,${SEA_Y})` });
  const ship = el("g", { class: "ship-rock" });     // see the lamp above: a CSS
                                                     // transform replaces the attribute
  ship.append(el("path", { d: "M -150 0 L 150 0 L 112 54 L -112 54 Z", class: "hull" }));
  ship.append(el("rect", { x: -62, y: -46, width: 124, height: 46, rx: 5, class: "cabin" }));
  for (let i = 0; i < 4; i++) {
    ship.append(el("rect", { x: -48 + i * 28, y: -36, width: 18, height: 16, rx: 3, class: "window" }));
  }
  ship.append(el("rect", { x: -4, y: -170, width: 8, height: 124, class: "mast" }));
  ship.append(el("path", { d: "M 4 -166 L 72 -140 L 4 -118 Z", class: "flag" }));

  // the dish, and the rings leaving it
  const dishY = -176;
  ship.append(el("path", { d: "M -22 -170 Q 0 -200 22 -170 Z", class: "dish" }));
  const beacon = el("circle", { cx: 0, cy: dishY, r: 9, class: "beacon" });
  ship.append(beacon);
  for (let i = 0; i < 3; i++) {
    const r = el("circle", { cx: 0, cy: dishY, r: 14, class: "ring" });
    r.style.animationDelay = (i * 1.1).toFixed(2) + "s";
    ship.append(r);
  }
  shipAt.append(ship);
  svg.append(shipAt);

  // the waterline, two moving wave bands
  for (const [y, cls, dur] of [[SEA_Y - 4, "wave w1", "7s"], [SEA_Y + 10, "wave w2", "11s"]]) {
    const w = el("path", {
      d: `M -200 ${y} q 50 -14 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0`,
      class: cls
    });
    w.style.animationDuration = dur;
    svg.append(w);
  }

  /* THE DIVER, out in the middle of all that water, head tipped back
     towards the ship. This is the person the rings are arriving at,
     and without them the picture was a ship and an empty sea. Drawn
     big enough to read at classroom distance, which is bigger than
     the perspective deserves - a diver to scale against a 1000-unit
     drop is a speck. */
  /* The diver, out in the middle of all that water with an arm up
     towards the ship. Without them this was a boat and an empty sea:
     the rings were arriving nowhere. */
  const meAt = el("g", { transform: "translate(455,396) rotate(-7) scale(1.5)" });
  const me = el("g", { class: "listener" });
  me.append(diver());
  meAt.append(me);
  svg.append(meAt);

  /* The submarine on the bottom, small. It is where the child came
     from, and it is drawn at a tenth of the ship's size to make the
     drop read. */
  const sub = el("g", { transform: "translate(520,596)" });
  sub.append(el("ellipse", { rx: 96, ry: 27, class: "sub" }));
  sub.append(el("rect", { x: -16, y: -44, width: 34, height: 22, rx: 5, class: "sub" }));
  sub.append(el("circle", { cx: -40, cy: -2, r: 7, class: "subport" }));
  sub.append(el("circle", { cx: -10, cy: -2, r: 7, class: "subport" }));
  sub.append(el("circle", { cx: 20, cy: -2, r: 7, class: "subport" }));
  sub.append(el("path", { d: "M 96 -14 L 128 -30 L 128 24 L 96 10 Z", class: "sub" }));
  svg.append(sub);

  svg.append(bubbles(420, 640, 8, 11));
  return svg;
}

/* ====================================================== 4. THE HATCH

   The way out, with the light panel beside it. The wheel is the thing
   the child turns at the very end, so it is big, centred and obviously
   a handle. The panel's twenty-five lamps are the chapter: the map says
   which ones to light, and the shape they make is the last digit. */
export function hatchScene() {
  const svg = stage("sc-hatch");

  svg.append(
    el("defs", {}, [
      el("linearGradient", { id: "wayup", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        el("stop", { offset: "0%", "stop-color": "#2f8fbe" }),
        el("stop", { offset: "100%", "stop-color": "#07263c" })
      ]),
      el("linearGradient", { id: "shiplight", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        el("stop", { offset: "0%", "stop-color": "#dff3ff", "stop-opacity": ".40" }),
        el("stop", { offset: "100%", "stop-color": "#dff3ff", "stop-opacity": "0" })
      ])
    ])
  );

  /* UP. The hatch used to be a door in a wall that filled the frame,
     so "open it and go up to the ship" had no up in it. The steel now
     stops a third of the way down and above it is open water, the
     surface, and the ship the child is climbing towards. */
  const TOP = 250;
  svg.append(el("rect", { x: 0, y: 0, width: VIEW.w, height: TOP, fill: "url(#wayup)" }));

  // the surface, and the ship sitting on it
  svg.append(el("path", {
    d: "M -200 92 q 50 -12 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0",
    class: "wave w1"
  }));

  /* The ship they are climbing towards, small and far off. The outer
     group holds the place and the inner one rocks: a CSS transform
     replaces the attribute, and the first version of this put the ship
     in the top-left corner of the frame. */
  const farAt = el("g", { transform: "translate(372,92)" });
  const far = el("g", { class: "ship-rock" });
  far.append(el("path", { d: "M -70 0 L 70 0 L 53 24 L -53 24 Z", class: "hull" }));
  far.append(el("rect", { x: -28, y: -21, width: 56, height: 21, rx: 4, class: "cabin" }));
  far.append(el("rect", { x: -2, y: -74, width: 5, height: 53, class: "mast" }));
  far.append(el("circle", { cx: 0, cy: -76, r: 6, class: "beacon" }));
  farAt.append(far);
  svg.append(farAt);

  // the ship's light, spreading down over the hatch
  svg.append(el("path", { d: "M 326 96 L 420 96 L 560 700 L 70 700 Z", fill: "url(#shiplight)" }));

  // the steel the hatch is set into
  svg.append(el("rect", { x: 0, y: TOP, width: VIEW.w, height: VIEW.h - TOP, class: "bulkhead" }));
  for (let y = TOP + 70; y < VIEW.h; y += 120) {
    svg.append(el("line", { x1: 0, y1: y, x2: VIEW.w, y2: y, class: "plateline" }));
  }

  /* The door. The ring of rivets is what makes a circle read as a steel
     hatch instead of a porthole or a dinner plate. */
  const door = el("g", { class: "hatchdoor", transform: "translate(312,448) scale(.86)" });
  door.append(el("circle", { r: 220, class: "doorplate" }));
  door.append(el("circle", { r: 196, class: "doorinner" }));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    door.append(el("circle", { cx: Math.cos(a) * 208, cy: Math.sin(a) * 208, r: 7, class: "rivet" }));
  }
  const wheel = el("g", { class: "wheel" });
  wheel.append(el("circle", { r: 104, class: "wheelring" }));
  wheel.append(el("circle", { r: 26, class: "wheelhub" }));
  for (let i = 0; i < 6; i++) {
    wheel.append(el("rect", {
      x: -8, y: -104, width: 16, height: 208, rx: 7, class: "spoke",
      transform: `rotate(${i * 30})`
    }));
  }
  door.append(wheel);
  svg.append(door);

  /* The pressure gauge. Pure decoration, and it earns its place: its
     needle twitches, which stops the scene looking like a photograph
     while the child is reading the map. */
  const gauge = el("g", { transform: "translate(792,320)" });
  gauge.append(el("circle", { r: 62, class: "gaugeface" }));
  gauge.append(el("circle", { r: 62, class: "gaugering" }));
  for (let i = 0; i <= 10; i++) {
    const a = (-220 + i * 26) * Math.PI / 180;
    gauge.append(el("line", {
      x1: Math.cos(a) * 44, y1: Math.sin(a) * 44,
      x2: Math.cos(a) * 54, y2: Math.sin(a) * 54, class: "tick"
    }));
  }
  gauge.append(el("line", { x1: 0, y1: 0, x2: 0, y2: -44, class: "needle" }));
  gauge.append(el("circle", { r: 7, class: "gaugehub" }));
  svg.append(gauge);

  /* The light panel. The game fills in the 25 lamps and wires up the
     clicks; this only builds the housing and hands back the group. */
  const panel = el("g", { transform: "translate(766,506) scale(.88)" });
  panel.append(el("rect", { x: -150, y: -150, width: 300, height: 300, rx: 18, class: "panelbox" }));
  panel.append(el("rect", { x: -128, y: -128, width: 256, height: 256, rx: 10, class: "panelface" }));
  const lamps = el("g", { class: "panellamps" });
  panel.append(lamps);
  svg.append(panel);

  /* The diver at the wheel. The chapter ends with them turning it and
     going up, so they are in the picture from the start, between the
     door and the panel, where the ship's light falls. */
  const atDoor = el("g", { transform: "translate(556,470) scale(1.05)" });
  const whoever = el("g", { class: "listener" });
  whoever.append(diver());
  atDoor.append(whoever);
  svg.append(atDoor);

  svg.append(bubbles(40, 300, 6, 5));
  // bubbles going up through the open water, so up has a direction
  svg.append(bubbles(300, 560, 7, 13));
  return { svg, lamps, door };
}
