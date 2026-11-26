/* ESCAPE THE SUNKEN SUBMARINE - a four-chapter mission, played from a
   real micro:bit on the end of a USB cable.
   =========================================================================

   A child plugs a micro:bit into the laptop. From then on the board IS
   the controller: tilt it and the swimmer swims, press A and they
   search, shake it and the captain's log answers. Four chapters give
   four digits and the four digits open the hatch.

   WHY CHAPTERS AND NOT FOUR BOXES ON ONE PAGE. The first version put
   the whole mission on one screen: a seabed on the left and four
   numbered cards on the right, each with a box to type a digit into. It
   worked and it read like a worksheet. A child could see all four
   answers were wanted before they had done anything, which is the
   feeling of being set homework, not of being somewhere.

   So the mission now moves. One scene at a time, each one drawn: the
   captain at his log, the open water, the rescue ship on the surface,
   and the hatch. A chapter is finished when the thing it is about
   actually happens - the board says the number, the last fish is
   caught, the radio comes through, the lights make the shape - and the
   digit flies up into the code bar by itself. Nobody types a digit.
   Nobody can guess one either, which the version with four input boxes
   could not honestly claim: a box that takes a digit takes 0 then 1
   then 2, and a determined nine-year-old is through all ten in under a
   minute.

   HOW THE BOARD TALKS TO THIS PAGE. One short line per change, down the
   USB cable at 115200 - a name, a space, and a value:

       L 1   tilted left        L 0   level again
       R 1 / U 1 / D 1          the other three
       A 1   button A pressed   B 1   button B
       G 1   logo touched       S 1   shaken
       P ..#..  a screen        T WORD   a scrolling word
       N 5      a number the board is showing

   Deliberately dull, and only when something CHANGES. Sending the state
   sixty times a second would work and would flood the cable; a line
   means "this just happened", which is what an input is.

   N IS READ BY WHICHEVER CHAPTER IS OPEN. The same line - a number -
   means the captain's log has woken up in chapter 1 and means the radio
   has come through in chapter 3. One board, one program, one kind of
   line, and the mission decides what it is for. That is why the board
   never needs reflashing between chapters. */

import { FISH, SEA, shuffle, layout, drawPlace } from "./seabed.js";
import { makeDiver, swim, nearest, drawDiver, placeDiver } from "./diver.js";
import { makeBoard, canDoUsb } from "./board.js";
import { el, captainScene, oceanScene, shipScene, hatchScene } from "./scenes.js";
import { makeEditor, SWIM } from "./editor.js";

/* The hatch code, chapter 1 to 4 in order. It is the only answer this
   page holds, and it is checked once, at the very end. */
const SECRET = "3752";

/* The pixel map: eleven lights that draw the numeral 2. */
const PAIRS = [[2,2],[1,0],[3,4],[3,1],[1,3],[2,0],[1,4],[3,2],[3,0],[2,4],[1,2]];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ======================================================= THE MISSION STATE */

const digits = [null, null, null, null];
let chapter = 0;
let reached = 1;                 // the furthest chapter unlocked so far

/* WINNING A DIGIT. The only way a number ever reaches the code bar.
   There is no typing, no marking and no second chance to get it wrong,
   because the chapter cannot be finished any way other than correctly:
   the fish are caught or they are not, the radio comes through or it
   does not. */
function win(n, value) {
  if (digits[n - 1] !== null) return;          // a chapter pays out once
  digits[n - 1] = String(value);

  const slot = $(`.slot[data-c="${n}"]`);
  slot.querySelector("i").textContent = value;
  slot.classList.add("got", "landing");
  setTimeout(() => slot.classList.remove("landing"), 900);

  $(`.rail button[data-ch="${n}"]`).classList.add("done");
  settle(n);                                   // settle the chapter's own note
  reached = Math.max(reached, Math.min(4, n + 1));
  paintRail();

  flash(n === 4
    ? "That is the last digit. The hatch is below you."
    : "Digit " + n + " is yours. It has gone up into the code.");

  const next = $(`.story[data-ch="${n}"] .nextbtn`);
  if (next) { next.hidden = false; next.focus({ preventScroll: true }); }
  if (digits.every(d => d !== null)) $("#hatchwrap").hidden = false;
}

/* SAVING A DIGIT - the last step of every chapter, and the same step
   in all four. It takes whatever the child has, right or wrong, and it
   NEVER refuses. See the note above the hatch for why. */
function saveDigit(n) {
  const box = $("#d" + n);
  const value = (box.value || "").trim();

  /* One character, 0 to 9. Anything else is a slip of the finger
     rather than an answer, and saying so beats quietly storing "q". */
  if (!/^[0-9]$/.test(value)) {
    tell(value === ""
      ? "Type the number into the box first, then save it."
      : "That is not a digit. Type one number from 0 to 9.");
    box.focus();
    box.select();
    return false;
  }
  if (digits[n - 1] === null) { win(n, value); return true; }

  /* A second save overwrites. win() deliberately pays out once, so
     changing an already-saved digit is done here by hand. */
  digits[n - 1] = String(value);
  const slot = $(`.slot[data-c="${n}"]`);
  slot.querySelector("i").textContent = value;
  slot.classList.add("landing");
  setTimeout(() => slot.classList.remove("landing"), 900);
  flash("Digit " + n + " is now " + value + ".");
  settle(n);
  return true;
}

/* Wire a chapter's save button once, however many times the chapter is
   opened and rebuilt. Enter in the box does the same thing. */
function onSave(id, fn) {
  const b = $(id);
  if (!b || b.dataset.wired) return;
  b.dataset.wired = "1";
  b.addEventListener("click", fn);

  const box = b.parentElement.querySelector(".digitbox");
  if (box) {
    box.addEventListener("keydown", e => { if (e.key === "Enter") fn(); });
    /* Typing a second character replaces the first rather than being
       swallowed by maxlength - a child correcting 6 to 7 should not
       have to reach for backspace. */
    box.addEventListener("beforeinput", e => {
      if (e.inputType === "insertText" && box.value.length === 1) box.value = "";
    });
  }
}

/* Each chapter's own running commentary, re-read after a save. */
function settle(n) {
  if (n === 2) taught();
  if (n === 4) lightHatch();
}

function flash(text) {
  const b = $("#flash");
  b.textContent = text;
  b.classList.remove("show");
  void b.offsetWidth;                          // restart the animation
  b.classList.add("show");
}

/* ========================================================== THE CHAPTERS */

const stage = $("#stage");
let leaving = null;              // whatever the open chapter needs stopping

function paintRail() {
  $$(".rail button").forEach(b => {
    const n = +b.dataset.ch;
    b.classList.toggle("on", n === chapter);
    b.disabled = n > reached;
  });
}

function goto(n) {
  if (n > reached) { flash("Finish chapter " + reached + " first."); return; }
  if (leaving) { leaving(); leaving = null; }

  /* Clear the SCENE, not the stage. The big fish counter lives over the
     water and is part of the furniture, not part of the picture -
     wiping the whole stage took it away on the first chapter change and
     it never came back. */
  [...stage.children].forEach(n => {
    if (!n.classList.contains("bigbox")) n.remove();
  });
  chapter = n;
  $$(".story").forEach(s => { s.hidden = +s.dataset.ch !== n; });
  paintRail();
  CHAPTER[n]();
  document.body.dataset.ch = n;
  showUnplug();   // the header button only exists from chapter 3
}

$$(".rail button").forEach(b => b.addEventListener("click", () => goto(+b.dataset.ch)));
$$(".nextbtn").forEach(b => b.addEventListener("click", () => goto(+b.dataset.next)));

const CHAPTER = {};

/* ------------------------------------------------------ 1. THE CAPTAIN */

CHAPTER[1] = function () {
  stage.append(captainScene());
  onSave("#savelog", () => saveDigit(1));
  tell("The captain is gone. His micro:bit is still on the log. " +
       "Wake it up.");
};

/* -------------------------------------------------------- 2. THE OCEAN

   The one chapter the child steers. The swimmer is driven by the tilt
   of the real board; searching a hiding place lets whatever is behind
   it out; and a fish that is out has to be CAUGHT, by swimming into it,
   before it is counted.

   Catching rather than spotting is the whole difference between this
   and the paper version. A fish that only had to be seen could be
   counted twice by a child who blinked, or missed entirely by a child
   looking at their blocks - and either way the number they wrote down
   would be a number they could not check. A fish you have swum into is
   in the net, and the net is on the screen. */

const CATCH = 104;                // how close the swimmer must get to a fish
const NOTICE = 340;               // how far off a fish notices the swimmer
const OPEN = 10;                  // how close to a hiding place before it opens
let world = null, places = [], searched = 0, caught = 0;
let fishes = [], diver = null, diverNode = null, near = null;
let loop = null, editor = null;

let oceanSvg = null;              // kept between visits, see below

CHAPTER[2] = function () {
  if (oceanSvg) { returnToSea(); return; }

  const { svg, world: w } = oceanScene(SEA.sand);
  oceanSvg = svg;
  stage.append(svg);
  world = w;

  places = layout(Math.random);
  const holding = shuffle(places.map((_, i) => i), Math.random).slice(0, FISH);
  places.forEach((p, i) => { p.fish = holding.includes(i); p.done = false; });
  for (const p of places) {
    p.node = drawPlace(p);
    /* Clicking still works. Not every cable in a classroom is alive at
       the moment it is needed, and a team whose board has died should
       lose the swimmer, not the lesson. */
    p.node.addEventListener("click", () => search(p));
    world.append(p.node);
  }

  fishes = []; searched = 0; caught = 0; near = null;
  diver = makeDiver();
  diverNode = drawDiver();
  world.append(diverNode);
  placeDiver(diverNode, diver);

  /* THE SWIMMER KNOWS NOTHING YET. Tilting does nothing, A does
     nothing, and that is the chapter: the child teaches it, one block
     at a time, and watches each one start working. */
  editor = makeEditor({ mount: $("#editor"), set: SWIM, onChange: () => taught() });

  onSave("#savefish", () => saveDigit(2));

  tally();
  showFish();
  taught();
  tell("Your swimmer does not know how to swim yet. Teach it.");
  runSea();
};

/* Coming back to a sea that is already there. */
function returnToSea() {
  stage.append(oceanSvg);
  tally();
  showFish();
  taught();
  tell(digits[1] === null
    ? "Back in the water. Your swimmer still knows what you taught it."
    : "Back in the water. Catch any you missed, then save again.");
  runSea();
}

function runSea() {

  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);   // a backgrounded tab
    last = now;                                       // must not leap
    swim(diver, steering(), dt);
    placeDiver(diverNode, diver);
    moveFish(dt);

    const was = near;
    near = nearest(diver, places);
    if (was !== near) {
      if (was && was.node) was.node.classList.remove("near");
      if (near) near.node.classList.add("near");
    }

    /* SWIMMING INTO SOMETHING SEARCHES IT - no button needed. A belongs
       to catching, and a chapter where one button both opens rocks and
       grabs fish would have a child pressing it hopefully at everything
       and never knowing which of the two just happened. Searching is
       something you do by going there; catching is something you
       decide. */
    if (near && !near.done) search(near);

    loop = requestAnimationFrame(step);
  };
  loop = requestAnimationFrame(step);
  leaving = () => { if (loop) cancelAnimationFrame(loop); loop = null; };
}

function search(p) {
  if (chapter !== 2 || !p || p.done) return;
  p.done = true;
  searched++;
  p.node.classList.add("done");
  p.node.classList.remove("near");
  if (p.fish) { release(p); pop(p, "a fish!"); }
  else pop(p, "nothing");
  tally();
}

/* A fish, let out and swimming. It wanders - a slow drift with a turn
   every second or so - rather than fleeing, because a fish that ran
   away from a swimmer the child cannot steer precisely would be cruel
   on a laptop trackpad and impossible on a tilted board. */
function release(p) {
  const x = p.x + p.w / 2, y = p.y + p.h / 2;
  const node = el("g", { class: "swimfish" });
  node.append(el("path", { d: "M -22 0 q 16 -15 32 0 q -16 15 -32 0 z", class: "fishbody" }));
  node.append(el("path", { d: "M 10 0 l 16 -11 l 0 22 z", class: "fishtail" }));
  node.append(el("circle", { cx: -12, cy: -3, r: 2.6, class: "fisheye" }));
  world.append(node);
  const a = Math.random() * Math.PI * 2;
  fishes.push({ x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 40, turn: 0, node });
  place(fishes[fishes.length - 1]);
}

function place(f) {
  const flip = f.vx < 0 ? 1 : -1;               // the drawing faces left
  f.node.setAttribute("transform", `translate(${f.x},${f.y}) scale(${flip},1)`);
}

function moveFish(dt) {
  for (let i = fishes.length - 1; i >= 0; i--) {
    const f = fishes[i];
    f.turn -= dt;
    if (f.turn <= 0) {                           // a new heading now and then
      f.turn = 0.8 + Math.random() * 1.6;
      const a = Math.random() * Math.PI * 2;
      f.vx = Math.cos(a) * (32 + Math.random() * 32);
      f.vy = Math.sin(a) * (16 + Math.random() * 18);
    }

    /* CURIOUS FISH. A fish close enough to notice the swimmer drifts
       towards them instead of carrying on at random.

       This is not a cheat to make the game easier, though it does. Real
       reef fish come and look at divers, which is the first thing
       anybody says after their first dive. And without it the chapter
       was a needle hunt: seven fish wandering a thousand-unit ocean,
       caught only by colliding with them, which in testing took most of
       a minute to land two. Seven of those is not a chapter, it is a
       queue. Curiosity turns it from hunting into herding - the child
       still has to go to the fish and gather them, which is the bit
       that feels like diving. */
    const dx = diver.x - f.x, dy = diver.y - f.y;
    const away = Math.hypot(dx, dy);
    if (away < NOTICE && away > 1) {
      const pull = (1 - away / NOTICE) * 95;
      f.vx += (dx / away) * pull * dt * 3;
      f.vy += (dy / away) * pull * dt * 3;
    }

    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.x < 40 || f.x > SEA.w - 40) { f.vx *= -1; f.x = Math.max(40, Math.min(SEA.w - 40, f.x)); }
    if (f.y < 60 || f.y > SEA.h - 40) { f.vy *= -1; f.y = Math.max(60, Math.min(SEA.h - 40, f.y)); }
    place(f);

    f.near = Math.hypot(f.x - diver.x, f.y - diver.y) < CATCH;
    f.node.classList.toggle("close", f.near);
  }
}

function tally() {
  $("#tally").textContent = caught === 1 ? "1 fish caught" : caught + " fish caught";
  $("#tally").classList.remove("full");
  $("#searched").textContent = searched
    ? "Searched " + searched + " of " + places.length + " places."
    : "Nothing searched yet.";
}

/* STEERING, THROUGH WHATEVER THEY BUILT.

   The board says which way it is tilted. It does NOT say which way to
   swim - that is the child's program's job, and until they write it a
   tilted board moves nothing at all.

   Running their blocks through here rather than straight into the
   swimmer is what makes the mistakes visible. Wire "on tilt up" to
   "swim down" and the swimmer goes the wrong way, every time,
   consistently, which is exactly what their program says to do. Put two
   swim blocks under one tilt and it goes diagonally. Neither is an
   error to be caught and explained; both are the computer doing as it
   was told, which is the only lesson in here that matters. */
function steering() {
  const go = { L: 0, R: 0, U: 0, D: 0 };
  if (!editor) return go;
  for (const tilt of ["L", "R", "U", "D"]) {
    if (!held[tilt]) continue;
    for (const dir of editor.dirsFor(tilt)) go[dir] = 1;
  }
  return go;
}

/* CATCHING. Only on button A, only when their program says A catches,
   and only when a fish is actually within reach. Swimming through a
   fish does nothing - the first version caught them on touch, and a
   child could finish the chapter without ever pressing a button. */
function grab() {
  if (!editor || !editor.catches()) {
    tell("Pressing A does nothing yet. Put catch the fish inside on button A pressed.");
    return;
  }
  const i = fishes.findIndex(f => f.near);
  if (i < 0) {
    /* "Nothing close enough" is true and useless at the one moment it
       matters most: when the water is empty because the rest of the
       fish are still behind rocks nobody has swum into yet. Say the
       thing they need to do next. */
    tell(fishes.length
      ? "Not close enough. Swim right up against a fish until it glows."
      : (searched < places.length
          ? "No fish out here. Go and search the rest - " +
            (places.length - searched) + " hiding places left."
          : "The sea is empty."));
    return;
  }

  const f = fishes[i];
  f.node.classList.add("caught");
  const gone = f.node;
  setTimeout(() => gone.remove(), 520);
  fishes.splice(i, 1);
  caught++;
  showFish();
  tally();

  if (!fishes.length && searched < places.length) {
    tell("That is " + caught + ". Now search the rest - " +
         (places.length - searched) + " hiding places still to look behind.");
  } else if (!fishes.length) {
    tell("That is " + caught + ", and the sea looks empty. Save your number " +
         "when you are sure.");
  } else {
    tell("Caught one! That is " + caught + ".");
  }
}

/* What the swimmer still cannot do. */
function taught() {
  const note = $("#agree");
  if (!note || !editor) return;
  if (digits[1] !== null) {
    note.textContent = "Saved " + digits[1] +
                       " as your second digit. Save again to change it.";
    note.className = "agree yes";
    return;
  }
  if (!editor.taught()) {
    note.textContent = "Build the blocks first - the swimmer cannot move yet.";
    note.className = "agree no";
    return;
  }
  note.textContent = "Go and catch them. Swim up to a fish, then press A.";
  note.className = "agree yes";
}

function pop(p, text) {
  const s = document.createElement("div");
  s.className = "pop";
  s.textContent = text;
  s.style.left = (p.x + p.w / 2) / SEA.w * 100 + "%";
  s.style.top = p.y / SEA.h * 100 + "%";
  stage.append(s);
  setTimeout(() => s.remove(), 1200);
}

/* --------------------------------------------------- 3. THE RESCUE SHIP */

CHAPTER[3] = function () {
  stage.append(shipScene());
  onSave("#savecode", () => saveDigit(3));
  tell(digits[2] !== null
    ? "The ship is still calling."
    : "The ship is calling, over and over. Go and teach your micro:bit to listen.");
};

/* ------------------------------------------------------- 4. THE HATCH */

let mapLamps = null, mapDoor = null;

/* THE LAST CHAPTER, AND THE ONLY ONE WHERE THE BOARD DRAWS SOMETHING.

   The pack's own final step: on logo pressed -> show leds, with the
   squares clicked in by hand off a list of coordinates. Turning
   "(3, 1)" into the fourth square across on the second row down is the
   skill, and it is the only place in the mission a child meets x and y.

   The panel on the hatch is no longer where they click. It is where
   their program's output lands - twenty-five lamps the size of a fist,
   lit by whatever they built, so the shape can be read from the back
   of the room. They press the logo on the board in their hand; the
   board shows it; the panel shows it; they read the number off it. */

CHAPTER[4] = function () {
  const { svg, lamps, door } = hatchScene();
  stage.append(svg);
  mapLamps = lamps;
  mapDoor = door;

  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      const g = el("g", { class: "cell", transform: `translate(${-102 + x * 51},${-102 + y * 51})` });
      g.append(el("rect", { x: -21, y: -21, width: 42, height: 42, rx: 7, class: "cellbox" }));
      g.append(el("circle", { r: 13, class: "celllamp" }));
      /* append() returns undefined, not the node - chaining off it threw
         on the very first lamp and left the panel empty. */
      const name = el("text", { y: 30, class: "cellname", "text-anchor": "middle" });
      name.textContent = x + "," + y;
      g.append(name);
      lamps.append(g);
    }
  }

  onSave("#savemap", () => saveDigit(4));

  $("#pairs").textContent = PAIRS.map(([x, y]) => `(${x}, ${y})`).join("   ");

  /* Already saved and come back? The hatch stays lit. */
  if (digits[3] !== null) lightHatch();

  tell(digits[3] !== null
    ? "The hatch is lit. Four digits - go and turn the wheel."
    : "The map is on the right. Go and draw it on your micro:bit.");
};

/* THE HATCH LIGHTS UP WHEN THEY SAVE THE LAST DIGIT.

   The panel used to show whatever the child had built in the page's
   own editor, live, as they built it. There is no such editor now -
   the shape is drawn on the micro:bit in their hand, by a program
   they wrote in MakeCode - so the panel had nothing driving it and
   sat dark for the whole chapter, which read as broken.

   So it lights on the save: they read the shape off their board, they
   write the number down, and the hatch answers by showing the same
   shape at the size of a fist. It is the scene agreeing with them
   rather than the page telling them - and it comes AFTER the reading,
   so it never does the reading for them. */
function lightHatch() {
  if (!mapLamps) return;
  const want = new Set(PAIRS.map(([x, y]) => y * 5 + x));
  [...mapLamps.querySelectorAll(".cell")].forEach((g, i) => {
    g.classList.toggle("lit", want.has(i));
  });
  if (mapDoor) mapDoor.classList.add("unlocked");
  tell("The hatch lights up and the wheel comes free. Four digits - " +
       "scroll down, turn it, and get inside.");
}

/* ================================================ WHAT THE BOARD SAYS

   The board's screen is the board's screen - it is in the child's hand
   and they read it there. What the page keeps is the running
   commentary: which way they are tilting, what just arrived, what the
   board is doing. */

/* A NUMBER MEANS DIFFERENT THINGS IN DIFFERENT CHAPTERS. In chapter 1
   it is the captain's log waking up; in chapter 3 it is the rescue
   ship's code arriving. Same line, same board, same program - the
   mission decides. Anywhere else it is just shown and ignored. */
function gotNumber(text) {
  const n = parseInt(text, 10);
  if (!Number.isFinite(n)) return;
  if (chapter === 1) logRead();
  /* Chapter 3 used to listen here too, back when the page ran the
     child's radio blocks. It does not any more: the number arrives on
     a board flashed from MakeCode, which has no cable to this page,
     and the child reads it off the screen in their hand. */
}

/* The log has shown a number. It is NOT the digit yet - it is a number
   on a screen, and the child decides it is the digit by saving it. */
function logRead() {
  tell("The log woke up. Read what your micro:bit is showing, then type it in.");
}

/* ========================================================= THE HINTS */

const HINTS = {
  1: ["Read the message A+B gave you again. It is telling you what to do.",
      "Shake it."],
  2: ["Each tilt block needs a swim block inside it. Tilt left should " +
      "swim left - check you have not swapped two of them over.",
      "Swim right up against a fish before you press A. If it is not " +
      "glowing, you are not close enough.",
      "Search every rock, crate, weed and corner. If the water looks " +
      "empty, there are still fish behind the things you have not touched."],
  3: ["Is your radio group exactly 7? The ship is not calling on any other number.",
      "The show number block goes INSIDE the on radio received block, not under it."],
  4: ["x goes across and y goes down. Both start at 0, not 1.",
      "The first pair, (2, 2), is the middle lamp."]
};
for (const n of Object.keys(HINTS)) {
  const story = $(`.story[data-ch="${n}"]`);
  if (!story) continue;
  const box = document.createElement("div");
  box.className = "hints";
  const btn = document.createElement("button");
  btn.className = "plain";
  btn.textContent = "Ask for a hint";
  const out = document.createElement("div");
  out.className = "hintout";
  let used = 0;
  btn.addEventListener("click", () => {
    if (used >= 2) return;
    const line = document.createElement("p");
    line.textContent = "Hint " + (used + 1) + ": " + HINTS[n][used];
    out.append(line);
    used++;
    if (used >= 2) { btn.disabled = true; btn.textContent = "No hints left"; }
    else btn.textContent = "Ask for the last hint";
  });
  box.append(btn, out);
  story.append(box);
}

/* =================================================== THE OXYGEN CLOCK */

let left = 45 * 60, ticking = null;
function face() {
  const m = Math.floor(left / 60), s = left % 60;
  $("#air").textContent = m + ":" + String(s).padStart(2, "0");
  $("#air").classList.toggle("low", left <= 5 * 60);
}
function stopClock() {
  if (ticking) { clearInterval(ticking); ticking = null; $("#start").textContent = "Start the clock"; }
}
$("#start").addEventListener("click", () => {
  if (ticking) { stopClock(); return; }
  $("#start").textContent = "Pause";
  ticking = setInterval(() => { left = Math.max(0, left - 1); face(); if (!left) stopClock(); }, 1000);
});
face();

/* ======================================================== THE HATCH

   The only thing in the mission that checks anything. Saving a digit
   never refuses - a child who writes 6 for the fish plays on like
   everyone else - so this is where a wrong count finally shows up,
   with four digits on the bar to look at and a reason to go back and
   search the rocks nobody opened.

   It says WRONG, not which one is wrong. Being told "your second
   digit is out" would hand back the one piece of work the chapter
   was for. */
$("#wheel").addEventListener("click", () => {
  const v = $("#verdict");
  const tried = digits.join("");
  if (tried === SECRET) {
    document.body.classList.add("escaped");
    v.textContent = "The wheel turns. The hatch swings open. You are in!";
    v.className = "verdict good";
    stopClock();
    finished(tried);
    return;
  }
  v.textContent = "The wheel will not turn. " + tried +
                  " is not the code - go back and check your numbers.";
  v.className = "verdict bad";
});

/* The card that says it is over. The verdict line stays - it is what
   the wheel itself says - but a class that has spent forty minutes on
   this gets something that stops the room, with the code they worked
   out written large. */
function finished(code) {
  $("#fincode").textContent = code;

  /* Only mention the time if they actually ran the clock. A made-up
     "45:00" under a card that says well done is a lie a child will
     notice. */
  const used = 45 * 60 - left;
  $("#fintime").textContent = used > 0 && used < 45 * 60
    ? "You did it in " + Math.floor(used / 60) + " min " + (used % 60) + " sec."
    : "";

  $("#finwrap").hidden = false;
  $("#finclose").focus();
}

$("#finclose").addEventListener("click", () => { $("#finwrap").hidden = true; });
$("#finwrap").addEventListener("click", (e) => {
  /* Clicking the dim area closes it; clicking the card does not, or a
     child reaching for the Close button misses and loses the card. */
  if (e.target === $("#finwrap")) $("#finwrap").hidden = true;
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#finwrap").hidden) $("#finwrap").hidden = true;
});

/* ================================================ THE BOARD ON THE CABLE */

/* WHAT THE BOARD IS DOING, AS A ROW OF LAMPS. A child whose program is
   not working needs to know, at a glance, whether the board is talking
   at all. Without it, "it's not working" could equally mean a dead
   cable, a wrong block or a flat battery, and the only way to tell
   them apart was to fetch the trainer. */

const held = { L: 0, R: 0, U: 0, D: 0, A: 0, B: 0, G: 0, S: 0 };
const HELD_LAMP = { L: 1, R: 1, U: 1, D: 1 };   // a tilt stays lit; a press blinks

function lamp(name, on) {
  const e = $(`.lamp[data-l="${name}"]`);
  if (!e) return;
  if (HELD_LAMP[name]) { e.classList.toggle("hit", !!on); return; }
  if (!on) return;
  e.classList.add("hit");
  setTimeout(() => e.classList.remove("hit"), 180);
}

function input(name, down) {
  const was = held[name];
  held[name] = down ? 1 : 0;
  lamp(name, down);
  if (!down || was) return;                     // only the down-edge acts
  /* IN CHAPTER 2, A COUNTS - exactly what the Diver program on the
     board is doing at the same moment, so the two numbers can never
     drift apart. Chapters 3 and 4 are made in MakeCode now and have
     no cable to this page, so nothing here listens for them. */
  if (chapter === 2 && name === "A") { grab(); return; }
}

/* THE BIG NUMBER, over the water where it cannot be missed.

   It counts the fish they have caught, and when the sea is empty the
   number it is showing IS the second digit - nothing is converted,
   looked up or revealed. That is the whole trick of this chapter: the
   answer is a thing they did, sitting in plain sight the entire time.

   Big on purpose. A micro:bit's own screen is seventeen millimetres
   across, and a child holding one at arm's length while steering a
   swimmer is not reading it. It never turns green: how many is all of
   them is the thing the child is deciding. */
function showFish() {
  const big = $("#bigcount");
  if (!big) return;
  big.textContent = caught;
  big.classList.remove("bumped");
  void big.offsetWidth;                         // restart the animation
  big.classList.add("bumped");
}

/* THE KEYBOARD IS A MICRO:BIT TOO, for setting the room up before the
   boards come out, and for the team whose cable has gone missing. */
const KEYS = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D",
               " ": "A", z: "A", x: "B", c: "G", v: "S" };
addEventListener("keydown", e => {
  const k = KEYS[e.key];
  if (!k || e.target.tagName === "INPUT") return;
  e.preventDefault();
  input(k, true);
});
addEventListener("keyup", e => {
  const k = KEYS[e.key];
  if (!k || e.target.tagName === "INPUT") return;
  input(k, false);
});

function handle(line) {
  if (!line) return;
  /* The board saying what is on its own screen. The page stopped
     DRAWING these when the child started holding the board - but it
     went on printing the raw line, so the strip under the scene filled
     up with "P .###.#...#..##........#.." and "T NOT ME". That is the
     wire protocol, not English, and a teacher reading it concludes
     the thing is broken. Say it in words instead. */
  const screen = /^([PTN])\s+(.+)$/.exec(line);
  if (screen) {
    const what = screen[2].trim();
    if (screen[1] === "T") {
      says("Your micro:bit is showing: " + what);
    } else if (screen[1] === "N") {
      says("Your micro:bit is showing the number " + what);
      gotNumber(what);
    } else {
      /* P is the 25 lights, row by row. There is nothing useful to
         read out - the child can see them - but it does prove the
         program is running, which is worth saying once. */
      says("Your micro:bit is awake and showing a picture.");
    }
    return;
  }
  const m = /^([A-Z])\s+([01])$/.exec(line);
  if (m && m[1] in held) { input(m[1], m[2] === "1"); return; }
  says(line);
}

function state(on) {
  /* NOTHING STAYS PRESSED ACROSS A DISCONNECT. A tilt is a pair of
     lines - "started" and "stopped" - and if the board is reflashed or
     unplugged between the two, the "stopped" never arrives: the swimmer
     swims into the wall for ever with a lamp stuck on, and the child
     has done nothing wrong. Anything the board was holding is let go. */
  if (!on) for (const k of Object.keys(held)) { held[k] = 0; lamp(k, false); }

  $$(".sstate").forEach(s => {
    s.textContent = on ? "micro:bit connected" : "no micro:bit";
    s.className = "state sstate " + (on ? "on" : "off");
  });
  document.body.classList.toggle("live", on);
  showUnplug();

  /* SAY WHICH BOARD THIS IS, WHERE IT CANNOT BE MISSED.

     The V1 warning used to go only to the thin serial strip under the
     picture. A V1 cannot run any of these programs - every flash is
     refused before it starts - so the child presses the green button,
     nothing happens, and the one sentence explaining why is in six
     point type at the bottom of the screen. Chapter 1 is the first
     flash anybody reaches, so that failure reads as "chapter 1 is
     broken". It belongs in the big line. */
  if (on && board.identity) {
    const v = board.identity.version;
    if (v === "V1") {
      tell("This is a micro:bit V1, and these programs need a V2 - the one " +
           "with a gold logo at the top and a speaker on the back. Swap the " +
           "board over.");
    } else if (v === "V2") {
      tell("micro:bit V2 connected. Press the green button to send the " +
           "program to it.");
    }
  }
}

function says(line) { $("#says").textContent = line; }
function tell(line) { $("#tell").textContent = line; }

function showProgress(frac) {
  const bar = $("#bar");
  const pct = Math.round((frac || 0) * 100);
  bar.style.width = pct + "%";
  bar.parentElement.classList.toggle("busy", pct > 0 && pct < 100);
}

const board = makeBoard({ onLine: handle, onState: state, onProgress: showProgress, onSay: says });

/* ----------------------------------------------------- LETTING IT GO.
   A micro:bit belongs to one page at a time. While this page holds
   one, MakeCode's own chooser does not list it at all - no error, no
   explanation, just a board that is not there - and chapters 3 and 4
   are made in MakeCode. So the warning appears exactly when it is
   true, with the click that fixes it, and nothing is said when this
   page is holding nothing. */
function showUnplug() {
  const held = board.connected;

  /* The header copy is for chapters 3 and 4 only. In 1 and 2 the game
     is played THROUGH the cable, and a button that drops it there
     would be a button that breaks the chapter you are in. */
  const top = $("#topletgo");
  if (top) {
    top.hidden = chapter < 3;
    top.classList.toggle("held", held);
  }

  $$(".unplug").forEach(p => {
    p.classList.toggle("held", held);
    const say = p.querySelector(".unplugsay");
    if (!say) return;
    say.innerHTML = held
      ? "<b>This page is holding your micro:bit</b>, so MakeCode will not " +
        "see it in its list. Press the button, then make your program."
      : "A micro:bit can only talk to one page at a time. If MakeCode " +
        "cannot find yours, this page is still holding it &mdash; press " +
        "the button, then try MakeCode again.";
  });
}

$$(".letgo").forEach(b => b.addEventListener("click", async () => {
  const was = b.textContent;
  b.disabled = true;
  b.textContent = "Letting go\u2026";
  try {
    /* Pressing this with nothing connected is not a mistake and must
       not look like one: a child who cannot tell whether the page has
       their board will press it to find out, and that is exactly the
       right thing to do. */
    const washeld = board.connected;
    await board.disconnect();      // this calls state(false) -> showUnplug()
    tell(washeld
      ? "Let go. MakeCode can see your micro:bit now. Make your program, " +
        "put it on the board, then come back and type the number in."
      : "This page was not holding your micro:bit, so MakeCode should " +
        "already see it. Check the cable is in at both ends.");
  } finally {
    b.textContent = was;
    b.disabled = false;
  }
}));

/* The wording depends on whether a board is held, and at load time
   nothing has told us yet. */
showUnplug();

/* ------------------------------------------------- THE ADDRESS BANNER.
   Up while the class is still arriving, down the moment the lesson
   starts. The small "link" button next to the clock brings it back,
   because somebody always walks in late. */
(function () {
  const bar = $("#linkbar"), show = $("#showlink"), hide = $("#hidelink");
  if (!bar) return;

  /* ALWAYS THE PUBLISHED ADDRESS, never the one in this browser's bar.
     The teacher runs this from a folder on their own machine, where
     the bar says localhost or file:// - addresses no child can reach.
     What the class needs is the one place everybody's Chromebook can
     get to, so the banner is a fixed signpost, not a mirror. */

  function swap(open) {
    bar.hidden = !open;
    if (show) show.hidden = open;
  }
  if (hide) hide.addEventListener("click", () => swap(false));
  if (show) show.addEventListener("click", () => swap(true));
  const clock = $("#start");
  if (clock) clock.addEventListener("click", () => swap(false));
})();

/* SENDING A PROGRAM: ONE BUTTON, THE WHOLE JOB. If no board is
   connected the button connects one first - the browser only opens its
   chooser on a real click, and this is a real click - and then sends.
   An earlier version greyed these out until a board was connected,
   which meant that any failure to connect left a child staring at a
   dead grey button with no way to try again. */
$$(".sendbtn").forEach(b => b.addEventListener("click", async () => {
  const was = b.dataset.label || b.textContent;
  b.dataset.label = was;
  b.disabled = true;
  console.log("[send] pressed:", b.dataset.name, b.dataset.send);
  try {
    if (!board.connected) {
      b.textContent = "Pick your micro:bit…";
      if (!await board.connect()) {
        /* They closed the chooser, or there was nothing in it. Both
           used to end here in silence, with the old label back and
           nothing said anywhere. */
        console.log("[send] no board after connect()");
        tell("No micro:bit was picked, so nothing was sent. Press the green " +
             "button again and choose your micro:bit from the list.");
        return;
      }
    }
    b.textContent = "Sending…";
    if (!await board.send(b.dataset.send, b.dataset.name)) {
      /* board.send has already named the step it died on, in the line
         under the picture. Say it again where they are looking. */
      console.log("[send] board.send returned false");
      tell("That did not flash. The line under the picture says which step " +
           "it stopped on - read it out if you need help.");
      return;
    }
    console.log("[send] flashed ok:", b.dataset.name);
  } catch (e) {
    /* Nothing here is meant to throw - board.send catches its own -
       but an exception that escaped left the button looking untouched
       and the page looking fine. */
    console.error("[send] threw", e);
    tell("That did not flash: " + ((e && e.message) || e) + ".");
  } finally {
    b.textContent = was;
    b.disabled = false;
  }
}));

state(false);
board.reopen();            // a board allowed once is remembered: no dialog
if (!canDoUsb()) {
  says("This browser cannot talk to a micro:bit. Use Chrome or Edge - " +
       "Safari and Firefox have no way to reach a USB device.");
  $$(".sendbtn").forEach(b => { b.disabled = true; });
}

/* A WAY IN WITHOUT A BOARD. Everything above arrives as one line of
   text, so one line of text is all it takes to rehearse it: open the
   console and call feed("N 5") or feed("L 1") and the page behaves
   exactly as it would with a micro:bit on the cable. It is here so the
   mission can be shown on a projector before a single board is handed
   out, and so it can be tested at all. */
window.feed = handle;
window.board = board;



/* LEAVE THE CABLE TIDY. Stopping the polling loop on the way out means
   the next page - usually this one again, a second later, because a
   child reloaded - does not inherit a reply to a question it never
   asked. board.js can recover from that anyway, but recovering costs a
   visible stumble and this costs nothing. */
addEventListener("beforeunload", () => { try { board.quiet(); } catch (e) {} });

/* ------------------------------------------------------------- GO */
goto(1);
