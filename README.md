# Escape the Sunken Submarine

A four-chapter mission for Grade 4, played with a real micro:bit on the
end of a USB cable. Four chapters give four digits; the four digits open
the hatch. The code is **3752**.

Built from the teacher's own pack, `Escape the Sunken Submarine.pdf`.

## Running it

Chrome or Edge, served over http (localhost counts):

```bash
cd ~/sub-mission && npx http-server -p 4180 -c-1
```

Safari and Firefox cannot reach a USB device at all, so the board will
not connect in them. Everything else works.

## The one button that matters

**Send it to my micro:bit**, step 2 of every chapter. It connects to
the board if nothing is connected yet and flashes the program in one
click — no file to find in a Downloads folder, no dragging onto a
drive in front of a class — then sends down the cable whatever the
child built in that chapter's editor.

There is no plug button. Connecting is not a step in the mission; it
is something that has to have happened before step 1 of chapter 1
works, and that button already does it. What is left in the header is
the part worth having: a chip that says whether a board is there.
(Unplugging was worse — a button labelled Unplug next to a cable
nobody wanted unplugged.)

A board that has been allowed once is remembered, so on a reload the
page picks it straight back up with no dialog.

## The four chapters

| # | Chapter | What the child does | Digit |
|---|---------|---------------------|-------|
| 1 | The Captain's Log | No code. Try A, B, A+B, read the clues, work out that it wants a **shake** | 3 |
| 2 | Catch the Fish | **Writes the swimmer's program** in the page's block editor: a tilt block for each direction, `catch the fish` under `on button A pressed` | 7 |
| 3 | Message from the Surface | **In real MakeCode:** `radio set group 7`, and `show number receivedNumber` on radio received. Flash it, read the ship's number | 5 |
| 4 | The Pixel Map | **In real MakeCode:** `on start` -> `show leds`, with the eleven squares from the map clicked in. Flash it, read the shape | 2 |

Chapter 1 is the discovery one and has no code in it by design - that is
how the pack has it. Chapter 2 is the easy one, the one the children
build by themselves while the harder one is being walked through.

## Every chapter is the same four things

Down the right-hand column, in this order:

1. **What is going on** - a few lines of story and the job.
2. **The task** - in chapters 1 and 2, an editor in the page and a
   send button; in chapters 3 and 4, the blocks to go and build in the
   real MakeCode.
3. **What the micro:bit showed** - a box to type that number into.
4. **Save** - and the digit flies up into the code bar.

Chapter 1 is the exception and has no editor: the pack puts no code
there, and inventing some would spoil the only chapter that is pure
discovery. It still sends a program, still shows a number, still has a
box and a Save.

**It is played on a real micro:bit.** The on-screen stand-in board, with
its A / B / A+B / Shake buttons, is gone. It was a kindness that cost
more than it gave: every chapter had to work two ways, every
instruction had to be hedged ("press A - or click A"), and a child with
a board in their hand could finish the whole mission without picking it
up. The mission is about a micro:bit, so it is played with a micro:bit.

**There is no screen on the page.** There is a micro:bit, in the
child's hand, with a screen on it, and every number in the mission is
read off that. The page used to carry a copy of it, which was one more
place to look and one more thing to disbelieve.

**The cable goes both ways.** A browser cannot compile blocks into a
hex, so for a while the send button was a pantomime: in chapter 3 it
put a program on the board that set no radio group at all, and then the
page announced that a number had arrived while the board in the child's
hand stayed dark. Now the Diver hex listens for short lines on the same
serial port it talks on -

```
G 7      tune the radio to group 7
H 1      show numbers that arrive (H 0 = do not)
M ....#  draw these 25 squares
```

- and pressing **send** flashes Diver and then tells the board what the
child built. Change a block afterwards and the board changes with it,
with no second flash. It is configuration rather than compilation; from
the far side of the cable it is the same thing, and the blocks they
clicked really do drive the hardware in their hand.

**Flashing ends with a reset.** Writing a program is not running one,
and on some DAPLink builds the board sits dark with the new program on
it - which a child reads as a failed send, so they press the button
again.

**The children type the digit in.** The page knows every one of these
numbers - it counted the fish, it sent the radio code, it drew the
shape - and it fills in none of them. Reading the answer off your own
work and writing it down was the step being done for them, and it is
the step that makes the number theirs.

**Saving never refuses.** It takes whatever they typed, right or wrong,
and opens the next chapter. The mission is to gather four digits; the
hatch at the end is the only thing that checks them. A child who saves
6 plays on like everyone else, tries 3652 on the wheel, is told the
code is wrong, and goes back with a reason to look behind the rocks
nobody opened. Saving again overwrites the slot.

**So a chapter you return to is the one you left.** The sea keeps its
fish, its searched places and its program; the radio and the pixel map
keep their blocks. A fresh ocean on re-entry would have made coming
back a punishment.

## Chapter 2: the child's program drives the swimmer

Five stacks, built by clicking: `on tilt left` -> `swim left`, the same
for right, up and down, and `on button A pressed` -> `catch the fish`.
No variables anywhere.

The editor is not a picture of a program - **the game runs it**. Tilt
the board and the page does not move the swimmer; it looks up what the
child put under that tilt block and does *that*. Wire `on tilt up` to
`swim down` and the swimmer goes down, every time, consistently, because
that is what the program says. Leave a hat empty and that tilt does
nothing. Both are the computer doing as it was told, which is the only
thing in the chapter worth learning, and neither is reported as an
error.

Writing before sending is deliberate. Sending first - which this did at
one point - teaches the wrong order: press a button, watch a bar fill,
and only then find out what you were meant to have written.

**The counter never says how many fish there are.** It says "4 fish
caught", not "4 of 7", and the big number over the water does not turn
green on the right answer. How many is all of them is the thing the
child is deciding.

**Catching is deliberately easy.** This is the chapter they do without
help, and the only new idea in it is "a tilt means nothing until you
say what it means" - hunting is not the lesson. So the reach is wide
(104 units against a diver about 50 across), fish notice the swimmer
from 340 away and drift over to look, and they wander slowly. A crude
autopilot that steers at the nearest fish and presses A clears the
water in twenty seconds, which is about the floor a nine-year-old with
a tilted board should be measured against.

**Nothing in this chapter goes to the micro:bit's screen.** The
program is swim and catch; the board is a controller and the count is
the big number on the picture. A board showing the total would be
answering the question the chapter asks.

## Chapters 3 and 4 happen in the real MakeCode

The page gives the task and takes the number. That is all it does for
these two: no block editor, no send button, nothing down the cable.
The child opens makecode.microbit.org, builds the blocks, clicks
Download, drags the file onto MICROBIT and reads the answer off the
screen in their own hand.

**Chapter 3.** The ship is calling on group 7 - the instructions say
so; it is not a guessing game. Their task is `on start` -> `radio set
group 7`, and `on radio received receivedNumber` -> `show number
receivedNumber`. The ship is a real micro:bit at the front of the room
running Surface Ship on a battery.

**Chapter 4.** The map is on the page. Their task is `on start` ->
`show leds`, clicking in the eleven squares the map lists. Read the
shape off the board, type the number in.

`show leds` rather than eleven `plot x y` blocks, because eleven of
anything is a lot of dragging for the last ten minutes of a lesson,
and the x/y reading - across first, then down, both from 0 - is the
same skill either way. The cost is that the shape appears in the
grid as they click it, so the number is not a surprise when the board
lights up. It is still their reading of the map that puts it there.

**Why they moved.** The page used to have its own block editor for
both: the child clicked blocks together here, the page ran them, and
the result went to the board over USB as settings - `G 7`, `H 1`,
`M ....#`. It worked, and it was a simulator of the thing the course
is actually for. It also put a fragile handshake between a child and
their answer, and when a write was lost the page said "listening on
group 7" at a board that was not, so the child debugged blocks that
were right all along.

**Chapter 2 keeps its editor and its cable**, because there the page
running their blocks *is* the lesson: a tilt means nothing until you
say what it means, and the only way to see that is to watch something
move when you tilt.

## One person, four pictures

The story is one diver: they swim out of a stuck submarine, find the
captain's micro:bit in the water, catch the fish, hear the rescue ship
and open the hatch to go up to it. The pictures used to say something
else. Chapter 1 was a dry room inside the submarine with the captain
sitting at a table; chapter 3 had nobody in it at all, just a boat and
an empty sea; chapter 4's hatch was a door in a wall with no up and no
ship. Now the captain floats **outside** the hull where his micro:bit
was found, the diver is in chapter 3 with an arm raised towards the
ship they can hear, and the hatch has open water, the surface and the
ship's light above it, so "open it and go up" is a direction.

The diver is drawn by one function and used in both scenes, standing
upright with four limbs at angles. Drawn swimming flat - body, fin and
helmet all on one line - at the size this appears on a classroom
screen it is a fish with a window in it, and it is a **person** who
catches the fish, hears the ship and opens the hatch.

**Anything animated needs two groups.** A CSS transform replaces an
element's `transform` attribute rather than adding to it, so a group
positioned by an attribute and animated by a keyframe loses its
position the instant the animation starts. The outer group holds the
place, the inner one moves. This caught the lamp, then the diver, then
the rescue ship, all three in the same afternoon.

## It is built for a school Chromebook

1366 by 768, which is about 640 real pixels of height once the browser
has taken its share. The whole game - scene, lamps, serial line, big
counter, the board's screen and the child's blocks - fits on one screen
at that size, and only the reading scrolls, in the story column's own
scrollbar. The scene is capped by the height of the window rather than
the width of its column, because a child steering a swimmer has to be
able to see the blocks they are steering it with.

**The teacher panel is gone.** The three `.hex` files are still served
from `microbit/` - `Surface Ship.hex`, `Captains Log.hex`, `Diver.hex` -
so the rescue ship is flashed the usual way: open the file and drag it
onto the MICROBIT drive. It still has to be on battery power at the
front of the room for the whole lesson, or every team's radio goes
quiet and their code is not the problem.

## How the board talks to the page

One short line per change, at 115200:

```
L 1  tilted left      L 0  level again       A 1 / B 1  buttons
R 1 / U 1 / D 1       G 1  logo touched      S 1  shaken
P ..#..  a screen     T WORD  a word         N 5  a number
```

`N` is read by whichever chapter is open: in chapter 1 it is the
captain's log waking up, in chapter 3 it is the radio coming through.
One board, one program, one kind of line — which is why the board never
needs reflashing between chapters.

Page to board, one line at a time:

```
G 7      tune the radio to group 7 (the board ticks to say it took it)
H 1      show numbers that arrive (H 0 = do not)
R 5      a call from the rescue ship
M ....#  draw these 25 squares
```

Rehearse any of it without a board: open the console and call
`feed("N 5")` or `feed("L 1")`. Chapter 3's light waits for a real
flash, which is right in a classroom and wrong on a projector — it
briefly made the chapter that most needs rehearsing the one that
could not be — so `sent(3)` says "pretend the program went down the
cable", and `feed("A 1")` then asks the ship to call.

## Boards to flash before the lesson

- **Diver** — every child's board. One click from the page.
- **Surface Ship** — **required again.** Chapter 3 is a real radio
  now: the children flash their own listening program from MakeCode,
  and there is no cable between their board and this page for the
  page to fake a call down. One board, on a battery pack, at the front
  all hour. If its tick stops blinking, every team's chapter 3 goes
  quiet and their code is not the problem. It also sends one extra
  call when you press **A**, for when you are at a child's desk.
- **Captain's Log** — optional, for chapter 1. The page's own buttons
  stand in for it otherwise.

All three open in MakeCode as blocks, with the source embedded, and
build with zero grey blocks.

## Four things that bit, in case they bite again

All four looked like "it just doesn't work" and none of the error
messages pointed anywhere near the cause.

**1. `startSerialRead` never returns.** It reads like "start reading"
and is actually `while (polling) { read; sleep }` — the promise settles
only when the loop is stopped. Awaiting it meant connecting never
finished, so the page never switched its buttons on, so the send button
stayed grey for ever. The flashing code was never reached.

**2. A flash cannot share a connection with the listening.** DAPLink has
one command endpoint and no way to match a reply to its command. A
serial poll already in the air gets read as the answer to "open the
flash", and dapjs throws `Flash error` — blaming the flash, which was
fine. `stopSerialRead` cannot help: it cancels the *next* poll, not the
one already sent. So `send()` drops the connection, opens a fresh silent
one to flash on, drops that, and opens a third to listen on.

**3. `claimInterface` waits for ever instead of failing.** A tab closed
mid-transfer leaves the device open with its interface claimed. The next
open does not error — it hangs. One `device.close()` before opening, and
it is clean. This is what made reloads unreliable, and reloads are
constant in a classroom.

**4. A CSS transform replaces an SVG `transform` attribute.** It does not
add to it. A group positioned by an attribute and animated by a keyframe
loses its position the moment the animation starts — the captain's lamp
swung from the top-left corner of the picture. Position on an outer
group, motion on an inner one. This one has now bitten three times:
the lamp, then the listening diver, then the rescue ship above the
hatch, each time in a group written from scratch beside a comment
explaining the rule.

## Not yet done

- Not hosted anywhere. GitHub Pages would give it the https that WebUSB
  wants away from localhost.
- No printable fish sheet for a paper run alongside the screen.
- Chapter 3 needs the Surface Ship board actually running; there is no
  way to rehearse it in the room except `feed("N 5")` in the console.
