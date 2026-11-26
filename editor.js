/* THE BLOCK EDITOR.
   =================

   One editor, two programs. Chapter 2's blocks teach a swimmer to swim;
   chapter 3's tune a radio. They are the same machinery because they
   are the same idea - a hat block saying WHEN, and blocks inside it
   saying WHAT - and a child who has built one should recognise the
   other on sight.

   WHAT THIS REPLACED, AND WHY. The first version of chapter 2 asked
   them to build a fish counter: make a variable called fish, put
   "change fish by 1" inside "on button A pressed", add a block to show
   it. Three new ideas stacked on top of each other before they were
   allowed to touch the game. It was too much, and worse, it was too
   much in the wrong place - the variable is the hardest idea in the
   whole mission and it was guarding the door to the most fun chapter.

   So the blocks now do the one thing a child actually wants to do when
   they pick up a micro:bit: MAKE SOMETHING MOVE. Tilt the board left
   and the swimmer goes left, because they said so. Nothing else in the
   hour gets a child to that feeling as fast.

   THE BUG THEY WILL MAKE IS THE BEST PART. Wire "on tilt up" to "swim
   down" and the swimmer goes the wrong way. It is funny, it is
   obviously wrong, it is entirely their doing, and it takes four
   seconds to fix. A child who has swapped two blocks back has
   understood event handling, and nobody had to use the words.

   NO DRAG AND DROP. Dragging is miserable on a school trackpad and
   impossible on a tablet with a cracked digitiser, and it is not what
   is being taught. Click a hat block to start a stack, click a block
   below it to put it inside, click the x to take it out. Every action
   here is a single tap. */

/* MakeCode's own drawer colours, so a block that is purple here is
   purple there. The swimming blocks are the game's own and are coloured
   like a MakeCode extension, which is what they are. */
const INPUT  = "#d400d4";         // Input
const BASIC  = "#1e90ff";         // Basic
const RADIOC = "#e3008c";         // Radio
const SWIMC  = "#1aab7a";         // this game's own blocks

/* ------------------------------------------------- chapter 2: swimming */

const SWIM_BLOCKS = {
  tiltL: { hat: true,  colour: INPUT, text: "on tilt left",        tilt: "L" },
  tiltR: { hat: true,  colour: INPUT, text: "on tilt right",       tilt: "R" },
  tiltU: { hat: true,  colour: INPUT, text: "on tilt up",          tilt: "U" },
  tiltD: { hat: true,  colour: INPUT, text: "on tilt down",        tilt: "D" },
  btnA:  { hat: true,  colour: INPUT, text: "on button A pressed", tilt: "A" },

  swimL: { hat: false, colour: SWIMC, text: "swim left",      dir: "L" },
  swimR: { hat: false, colour: SWIMC, text: "swim right",     dir: "R" },
  swimU: { hat: false, colour: SWIMC, text: "swim up",        dir: "U" },
  swimD: { hat: false, colour: SWIMC, text: "swim down",      dir: "D" },
  grab:  { hat: false, colour: SWIMC, text: "catch the fish", grab: true }
};

export const SWIM = {
  blocks: SWIM_BLOCKS,
  start: "tilt left",
  done: "Your swimmer knows what to do. Go and find the fish.",

  /* Said in plain words, and only ever about what is NOT there yet.
     Never "well done" - the swimmer moving is the well done. */
  missing(hats) {
    const want = [];
    for (const id of ["tiltL", "tiltR", "tiltU", "tiltD"]) {
      const h = hats.find(x => x.id === id);
      if (!h || !h.body.some(b => SWIM_BLOCKS[b].dir)) {
        want.push(SWIM_BLOCKS[id].text.replace("on ", ""));
      }
    }
    const a = hats.find(x => x.id === "btnA");
    if (!a || !a.body.some(b => SWIM_BLOCKS[b].grab)) want.push("catching");
    return want.length ? "Still to teach it: " + want.join(", ") + "." : "";
  },

  api(hats) {
    return {
      /* Which way the swimmer should go while this tilt is held. A
         list, not one direction, so a child who put two swim blocks in
         one hat gets exactly what they asked for - diagonally. */
      dirsFor(tilt) {
        const h = hats().find(x => SWIM_BLOCKS[x.id].tilt === tilt);
        return h ? h.body.map(b => SWIM_BLOCKS[b].dir).filter(Boolean) : [];
      },

      /* Does pressing A actually catch anything yet? */
      catches() {
        const h = hats().find(x => x.id === "btnA");
        return !!h && h.body.some(b => SWIM_BLOCKS[b].grab);
      }
    };
  }
};

/* ---------------------------------------------------- chapter 3: radio

   The same blocks the pack asks for in real MakeCode, plus two wrong
   groups and a wrong show block to choose between. Decoys are not
   cruelty here: a palette holding only the right answer is a jigsaw,
   and the whole of this chapter is the idea that a radio has to be
   tuned to the SAME NUMBER as the thing you want to hear. Offer only
   group 7 and that idea never comes up. */

const RADIO_BLOCKS = {
  onStart: { hat: true,  colour: BASIC,  text: "on start" },
  onRadio: { hat: true,  colour: RADIOC, text: "on radio received receivedNumber" },

  /* ONE block with a dial, not one block per group. Three fixed
     blocks - 1, 7 and 9 - made the chapter a three-way multiple
     choice with the answer sitting in the middle, and there is no
     tuning in that. The dial is the knob: turn it, wait for the ship,
     read the cross or the arrows. */
  setGroup: { hat: false, colour: RADIOC, text: "radio set group",
              group: true, nums: [{ min: 0, max: 20, start: 1 }] },

  showGot:  { hat: false, colour: BASIC, text: "show number receivedNumber", shows: true },
  showZero: { hat: false, colour: BASIC, text: "show number 0",              shows: false }
};

export const RADIO = {
  blocks: RADIO_BLOCKS,
  start: "on start",
  done: "Your radio is tuned. Now listen.",

  missing(hats) {
    const start = hats.find(x => x.id === "onStart");
    const recv  = hats.find(x => x.id === "onRadio");
    const want = [];
    if (!start || !start.body.some(b => RADIO_BLOCKS[b].group)) {
      want.push("set a radio group in on start");
    }
    if (!recv) want.push("add on radio received");
    else if (!recv.body.length) want.push("put a block inside on radio received");
    return want.length ? "Still to do: " + want.join(", ") + "." : "";
  },

  api(hats, nums) {
    return {
      /* Which group the board is listening on - whatever the LAST set
         group block says, because that is what a micro:bit does when
         on start runs two of them one after the other. */
      group() {
        const h = hats().find(x => x.id === "onStart");
        if (!h) return null;
        let g = null;
        h.body.forEach((b, at) => {
          if (RADIO_BLOCKS[b].group) {
            const v = nums().get(h.id + ":" + at + ":0");
            g = v === undefined ? null : v;
          }
        });
        return g;
      },

      /* Is there anything at all under on radio received? */
      handles() {
        const h = hats().find(x => x.id === "onRadio");
        return !!h && h.body.length > 0;
      },

      /* Does it show the number that came in, or a number of its own? */
      showsIncoming() {
        const h = hats().find(x => x.id === "onRadio");
        return !!h && h.body.some(b => RADIO_BLOCKS[b].shows === true);
      }
    };
  }
};

/* ----------------------------------------------- chapter 4: the map

   One dot at a time. This was show leds with a 5x5 grid of squares
   inside it, which is the MakeCode block and still the wrong block
   for this chapter: the grid IS the answer. Click eleven squares and
   the 2 appears under your finger, drawn by you, before the program
   has run at all - there is nothing left to send and nothing left to
   read.

   plot x y draws ONE dot and shows nothing. Eleven of them, each with
   its pair turned in on two dials, and the shape only exists on the
   micro:bit after the logo is pressed. The reading is the chapter, so
   the reading has to happen on the board.

   It is also closer to how a child thinks about a list of
   coordinates: one line, one dot, in order, the way a turtle draws. */

const LED_BLOCKS = {
  onLogo:  { hat: true,  colour: INPUT, text: "on logo pressed" },
  plot:    { hat: false, colour: BASIC, text: "plot x y", plots: true,
             nums: [{ min: 0, max: 4, start: 0 }, { min: 0, max: 4, start: 0 }] },
  clearIt: { hat: false, colour: BASIC, text: "clear screen", clears: true }
};

export const LEDS = {
  blocks: LED_BLOCKS,
  start: "on logo pressed",
  done: "Press the logo on your micro:bit to run it.",

  missing(hats) {
    const h = hats.find(x => x.id === "onLogo");
    if (!h) return "Still to do: add on logo pressed.";
    if (!h.body.some(b => LED_BLOCKS[b].plots)) {
      return "Still to do: put a plot block inside on logo pressed.";
    }
    return "";
  },

  api(hats, nums) {
    /* RUN THE BLOCKS, IN ORDER. Not "collect every plot block" - in
       order, honouring clear screen, because a child who puts clear
       screen at the bottom should watch their dots disappear. The
       computer does what the program says; that is the whole lesson
       of the chapter and it costs four lines. */
    const run = () => {
      const h = hats().find(x => x.id === "onLogo");
      if (!h) return null;
      let rows = [".....", ".....", ".....", ".....", "....."];
      h.body.forEach((b, at) => {
        const spec = LED_BLOCKS[b];
        if (spec.clears) {
          rows = [".....", ".....", ".....", ".....", "....."];
        } else if (spec.plots) {
          const x = nums().get(h.id + ":" + at + ":0");
          const y = nums().get(h.id + ":" + at + ":1");
          if (x === undefined || y === undefined) return;
          const r = rows[y].split("");
          r[x] = "#";
          rows[y] = r.join("");
        }
      });
      return rows;
    };

    return {
      pattern: run,

      /* How many dots they have asked for. Said back to them as a
         count because "9 dots, the map lists 11" is something a child
         can act on - and it says nothing about the shape. */
      dots() {
        const h = hats().find(x => x.id === "onLogo");
        return h ? h.body.filter(b => LED_BLOCKS[b].plots).length : 0;
      },

      showsLeds() {
        const h = hats().find(x => x.id === "onLogo");
        return !!h && h.body.some(b => LED_BLOCKS[b].plots);
      }
    };
  }
};

/* ------------------------------------------------------- the editor */

export function makeEditor({ mount, set, onChange }) {
  const BLOCKS = set.blocks;
  let hats = [];              // [{ id, body: [ids] }]
  let selected = null;

  /* A block can carry numbers you turn - MakeCode's set group has one,
     plot has two - and they are the only inputs in this editor that
     are not a click on a block. Keyed by hat, slot and which dial, so
     they stay put when the program is redrawn around them. */
  const nums = new Map();

  mount.textContent = "";
  mount.className = "editor";

  const palette = document.createElement("div");
  palette.className = "palette";
  const work = document.createElement("div");
  work.className = "work";
  const pTitle = document.createElement("h4"); pTitle.textContent = "Blocks";
  const wTitle = document.createElement("h4"); wTitle.textContent = "Your program";
  mount.append(pTitle, wTitle, palette, work);

  for (const [id, b] of Object.entries(BLOCKS)) {
    const p = pill(id, b, false, null);
    if (b.nums) {
      const hintNums = document.createElement("span");
      hintNums.className = "dialhint";
      hintNums.textContent = b.nums.map(n => n.start).join("  ");
      p.append(hintNums);
    }
    p.addEventListener("click", () => add(id));
    palette.append(p);
  }

  function pill(id, b, removable, key) {
    const d = document.createElement("div");
    d.className = "pill " + (b.hat ? "hat" : "stat");
    d.style.background = b.colour;
    d.dataset.id = id;
    const t = document.createElement("span");
    t.textContent = b.text;
    d.append(t);

    if (b.nums && removable) {
      b.nums.forEach((spec, i) => d.append(dialFor(key + ":" + i, spec)));
    }

    if (removable) {
      const x = document.createElement("button");
      x.className = "x";
      x.textContent = "×";
      x.title = "take this block out";
      x.addEventListener("click", (e) => { e.stopPropagation(); remove(d); });
      d.append(x);
    }
    return d;
  }

  function add(id) {
    const b = BLOCKS[id];
    if (b.hat) {
      /* One of each, because a micro:bit allows one of each. A child
         who builds two here would build two there and lose the first
         without being told why. */
      if (hats.some(h => h.id === id)) { selected = hats.find(h => h.id === id); draw(); return; }
      hats.push({ id, body: [] });
      selected = hats[hats.length - 1];
    } else {
      if (!selected) { note("Click a hat block first, then put this inside it."); return; }
      selected.body.push(id);
    }
    draw();
  }

  function remove(node) {
    const i = +node.closest("[data-hat]").dataset.hat;
    if (node.classList.contains("hat")) {
      forgetDials(hats[i].id, hats[i].body.length);
      hats.splice(i, 1);
    } else {
      const at = +node.dataset.at;
      shiftDials(hats[i].id, at, hats[i].body.length);
      hats[i].body.splice(at, 1);
    }
    selected = hats[Math.min(i, hats.length - 1)] || null;
    draw();
  }

  /* Slot `at` is going away: drop its dials and pull every slot below
     it up by one. */
  function shiftDials(hatId, at, length) {
    for (let s = at; s < length; s++) {
      for (let d = 0; d < 4; d++) {
        const here = hatId + ":" + s + ":" + d;
        const below = hatId + ":" + (s + 1) + ":" + d;
        if (nums.has(below)) nums.set(here, nums.get(below));
        else nums.delete(here);
      }
    }
  }

  function forgetDials(hatId, length) {
    for (let s = 0; s < length; s++)
      for (let d = 0; d < 4; d++) nums.delete(hatId + ":" + s + ":" + d);
  }

  function note(text) {
    const n = mount.querySelector(".ednote");
    if (n) n.textContent = text;
  }


  /* A dial: two big buttons and a number between them, because a
     nine-year-old turning one should be able to hit it. It wraps at
     both ends, so there is no way to get stuck against a limit. */
  function dialFor(key, spec) {
    if (!nums.has(key)) nums.set(key, spec.start);

    const box = document.createElement("span");
    box.className = "dial";

    const show = document.createElement("b");
    show.textContent = nums.get(key);

    const step = (by) => (ev) => {
      ev.stopPropagation();
      let v = nums.get(key) + by;
      if (v < spec.min) v = spec.max;
      if (v > spec.max) v = spec.min;
      nums.set(key, v);
      show.textContent = v;
      if (onChange) onChange();
    };

    const down = document.createElement("button");
    down.type = "button"; down.className = "dialbtn"; down.textContent = "\u2212";
    down.addEventListener("click", step(-1));

    const up = document.createElement("button");
    up.type = "button"; up.className = "dialbtn"; up.textContent = "+";
    up.addEventListener("click", step(1));

    box.append(down, show, up);
    return box;
  }

  function draw() {
    work.textContent = "";
    if (!hats.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Click a block on the left to start.";
      work.append(empty);
    }
    hats.forEach((h, i) => {
      const box = document.createElement("div");
      box.className = "hatbox" + (h === selected ? " sel" : "");
      box.dataset.hat = i;
      box.addEventListener("click", () => { selected = h; draw(); });
      box.append(pill(h.id, BLOCKS[h.id], true, null));

      const body = document.createElement("div");
      body.className = "body";
      h.body.forEach((id, at) => {
        const p = pill(id, BLOCKS[id], true, h.id + ":" + at);
        p.dataset.at = at;
        body.append(p);
      });
      if (!h.body.length) {
        const slot = document.createElement("div");
        slot.className = "slot-empty";
        slot.textContent = "put a block in here";
        body.append(slot);
      }
      box.append(body);
      work.append(box);
    });

    const n = document.createElement("p");
    n.className = "ednote";
    n.textContent = missing();
    work.append(n);
    if (onChange) onChange();
  }

  /* An empty program is not a finished one. An early version let the
     block set answer this on its own, and the set returned "" when
     there were no blocks at all - which everything downstream read as
     "nothing is missing", so a child who had built nothing was told to
     go and catch the fish. Emptiness is checked here, first. */
  function missing() {
    if (!hats.length) return "Still to do: everything. Start with " + set.start + ".";
    return set.missing(hats) || set.done;
  }

  const api = set.api(() => hats, () => nums);
  api.taught = () => !missing().startsWith("Still");
  api.say = () => missing();

  draw();
  return api;
}
