/* THE MICRO:BIT ON THE END OF THE CABLE.
   ======================================

   One USB connection does both jobs: it SENDS the program to the board
   and then LISTENS to it. That is the point of doing it this way - a
   child presses one button, picks their micro:bit out of the browser's
   list, and is playing. No file to find in a Downloads folder, no
   dragging onto a drive, no "miss, which one is mine".

   HOW IT WORKS. A micro:bit's USB socket goes to a second chip called
   DAPLink, which is what makes the MICROBIT drive appear and what
   MakeCode talks to when it downloads straight to the board. DAPLink
   speaks a protocol called CMSIS-DAP, and `dapjs` speaks it over
   WebUSB - so the same connection that flashes the board can also read
   the lines the program prints.

   ONE COMMAND AT A TIME. THIS IS THE WHOLE DIFFICULTY.
   ----------------------------------------------------
   DAPLink has a single command endpoint and no way to tell one reply
   from another: you send a command, you read the next packet back, and
   you trust that the packet belongs to your command. Nothing enforces
   it. So the moment two parts of this file are talking at once, one of
   them reads the other's reply, the exchange is out of step, and dapjs
   throws - usually somewhere unrelated, several commands later.

   That is not hypothetical; it is the bug that stopped this working.
   Listening is not a passive thing: startSerialRead polls the board
   every 50 ms, for ever, on its own timer, which nothing here owns.
   Flashing while that loop is running means a flash command and a
   serial poll in the air together, and the flash dies. stopSerialRead
   is not enough on its own either - it cancels the next poll, not the
   one already sent, so a flash started immediately afterwards can
   still collide with the reply.

   So this file keeps two rules, and everything else follows from them:

     1. NOTHING ELSE TALKS TO THE BOARD WHILE IT IS LISTENING. The
        board is identified once, during connect, BEFORE listening
        starts, and the answer is kept. Asking again later would be a
        collision.

     2. FLASHING STOPS THE LISTENING FIRST, AND WAITS. Cancel the poll,
        give the one in flight time to land, flash, then start
        listening again. SETTLE below is that wait.

   A lock does the rest: connect, send and disconnect take it in turns,
   so two clicks on two buttons cannot overlap.

   WHY THE LIBRARY IS IN THIS FOLDER and not on a CDN. A classroom's
   wifi is the least reliable thing in the room. Everything this page
   needs is beside it.

   WHICH FILE GETS SENT. The .v2.hex, built for the micro:bit V2 that
   this class uses. The plain .hex is a Universal Hex - it carries a V1
   image and a V2 image in one file, which is what you want when you
   drag it onto the drive, and more than DAPLink's flash command wants
   to be handed.

   CHROME AND EDGE ONLY. WebUSB does not exist in Safari or Firefox.
   There is no way round that and it is not a fault in this page. */

const MICROBIT_VENDOR = 0x0d28;   // ARM, who make the DAPLink chip
const BAUD = 115200;
const SETTLE = 300;               // ms for an in-flight serial poll to land

export function canDoUsb() {
  return typeof navigator !== "undefined" && !!navigator.usb;
}

const wait = (ms) => new Promise(r => setTimeout(r, ms));

/* NOTHING IS ALLOWED TO HANG THE PAGE. A USB call on a handle the
   browser has quietly invalidated can simply never settle, and an
   awaited promise that never settles is a frozen mission with a class
   watching. Everything that touches the cable goes through here. */
function within(ms, job, what) {
  return Promise.race([
    job,
    new Promise((_, no) => setTimeout(() => no(new Error(what + " took too long")), ms))
  ]);
}

export function makeBoard({ onLine, onState, onProgress, onSay }) {
  let link = null;
  let device = null;
  let identity = null;            // asked once, before listening starts
  let listening = false;
  let tail = "";                  // half a line, waiting for the rest
  let step = "";
  let lock = Promise.resolve();   // one job at a time

  /* Every step says what it is doing, and that is not decoration. This
     runs on a school laptop, on somebody else's micro:bit, with a class
     waiting. "It did not work" is not a fault report anybody can act
     on; "stopped while sending Diver" is. */
  const at = (what) => { step = what; onSay(what + "…"); console.log("[board]", what); };

  const failed = (e) => {
    console.error("[board] failed while " + step, e);
    onSay("Stopped while " + step + " — " + ((e && e.message) || String(e)) +
          ". The full error is in the console: right-click, Inspect, Console.");
  };

  /* Jobs queue behind each other rather than running together, because
     two at once is the collision described at the top of this file. */
  function only(job) {
    const run = lock.then(job, job);
    lock = run.then(() => {}, () => {});
    return run;
  }

  /* The board writes short lines and the stream arrives in whatever
     lumps it likes. Keeping the tail is the bit people forget, and it
     only bites under fast input - which is exactly when a child is
     tilting the board about. */
  function chunk(data) {
    if (typeof data !== "string" || !data) return;
    tail += data;
    const lines = tail.split(/\r?\n/);
    tail = lines.pop();
    for (const line of lines) if (line.trim()) onLine(line.trim());
  }

  /* ---------------------------------------------- talking to the chip */

  /* DO NOT AWAIT startSerialRead. IT NEVER COMES BACK.

     It reads as if it were one job - "start reading" - and it is not:
     inside, it is `while (polling) { read; sleep }`. The promise it
     hands back settles only when stopSerialRead has ended the loop,
     which for us means when the child unplugs.

     Awaiting it was the bug that made this whole thing look broken.
     Connecting never finished, so the page never reached the line that
     switches its buttons on, so the "send" button stayed grey for ever
     and the only thing a teacher could report was that pressing it did
     nothing. The program was never the problem; the await was.

     So the loop is started and deliberately left running, with a catch
     on it - unhandled, a mid-lesson unplug would otherwise turn into a
     console full of red that means nothing to anybody. */
  async function startListening() {
    if (listening) return;
    at("setting the speed to " + BAUD);
    await link.setSerialBaudrate(BAUD);
    at("starting to listen");
    listening = true;
    link.startSerialRead(50).catch(e => {
      if (!listening) return;                  // we stopped it on purpose
      console.warn("[board] the listening loop ended", e);
      onSay("Lost the micro:bit. Is the cable still in?");
      listening = false;
    });
  }

  /* Cancel the poll, then WAIT. The wait is the point: stopSerialRead
     stops the next one being sent, and says nothing about the one whose
     reply has not come back yet. */
  async function stopListening() {
    if (!listening) return;
    at("pausing the listening");
    try { link.stopSerialRead(); } catch (e) { console.warn("[board] stopSerialRead", e); }
    listening = false;
    await wait(SETTLE);
  }

  /* Asked ONCE, before any listening, and kept. A DAPLink too old to
     flash over WebUSB is a real possibility on a second-hand micro:bit,
     and it looks exactly like a fault in this page unless we ask. */
  async function identify() {
    const out = {};
    for (const [name, id] of [["product", 2], ["serial", 3], ["firmware", 4]]) {
      try { out[name] = String(await link.dapInfo(id) || "").replace(/\0+$/, ""); }
      catch (e) { out[name] = "?"; }
    }
    /* 9900 and 9901 are a micro:bit V1; 9903 upwards is a V2. Worth
       knowing, because the file we send is built for a V2. */
    const id4 = (out.serial || "").slice(0, 4);
    out.version = /^99(00|01)/.test(id4) ? "V1" : /^99\d\d/.test(id4) ? "V2" : "?";
    out.usb = device ? { vid: device.vendorId, pid: device.productId,
                         name: device.productName } : null;
    identity = out;
    console.log("[board] identity", out);
    if (out.version === "V1") {
      onSay("That is a micro:bit V1. This game needs a V2 - the one with a " +
            "gold logo at the top and a speaker on the back.");
    }
    return out;
  }

  /* Send one line to the board. Harmless when nothing is connected -
     a chapter that wants to configure the board can simply try.

     THE LISTENING HAS TO STOP FIRST. This is the same rule the flash
     obeys and for the same reason, spelled out at the top of this
     file: DAPLink has one command endpoint and no way to tell which
     command a reply belongs to, so a serial poll already in the air
     gets read as the answer to the next thing sent. Writing straight
     into a connection that is polling every 50ms loses the write -
     silently, most of the time - which is why boards sat on their
     default radio group while the page insisted they were on 7.

     A flash needs a whole new connection to be safe. A write does
     not: stop the poll, wait for the reply that is already coming,
     write, start polling again. */
  async function writeAll(lines) {
    if (!link || !lines.length) return false;
    return only(async () => {
      const wasListening = listening;
      let ok = true;
      try {
        if (wasListening) await stopListening();
        /* All of them inside ONE pause. Stopping and restarting the
           listening per line would pay the settle wait twice over and
           flicker the status line through "pausing", "setting the
           speed", "starting to listen" for every short string. */
        for (const line of lines) {
          try {
            await within(2500, link.serialWrite(line + "\n"), "talking to the board");
            console.log("[board] wrote", JSON.stringify(line));
          } catch (e) {
            console.warn("[board] write failed", JSON.stringify(line), e);
            ok = false;
          }
        }
      } catch (e) {
        console.warn("[board] could not pause the listening", e);
        ok = false;
      } finally {
        /* Back to listening whatever happened, or the board goes deaf
           for the rest of the lesson after one failed write. */
        if (wasListening && link && !listening) {
          try { await startListening(); }
          catch (e2) { console.warn("[board] could not listen again", e2); }
        }
      }
      return ok;
    });
  }

  const write = (line) => writeAll([line]);

  async function shut() {
    try { if (link && listening) link.stopSerialRead(); } catch (e) {}
    try { if (link) await link.disconnect(); } catch (e) {}
    link = null;
    listening = false;
    tail = "";
  }

  /* Opening the connection, once a device is in hand - however it got
     there. The chooser and the silent reopen both land here, so there
     is one copy of the order that matters: listeners on, connect,
     identify, and only THEN listen. */
  async function open(listen, attempt = 1) {
    try {
      at("opening the USB connection");

      /* CLOSE WHATEVER IS ALREADY HOLDING IT. A tab that was closed
         mid-transfer, or a connection this page gave up on, can leave
         the device open with its interface still claimed. Claiming an
         interface that is already claimed does not fail - it waits,
         and waits, which is what the timeouts in here were catching
         rather than curing. One close, and the next open is clean. */
      try {
        if (device.opened) await within(2500, device.close(), "closing the old connection");
      } catch (e0) { console.warn("[board] closing the stale handle", e0); }

      const transport = new window.DAPjs.WebUSB(device);
      link = new window.DAPjs.DAPLink(transport);
      link.on(window.DAPjs.DAPLink.EVENT_SERIAL_DATA, chunk);
      if (onProgress) link.on(window.DAPjs.DAPLink.EVENT_PROGRESS, onProgress);
      at("connecting to the board");
      await within(8000, link.connect(), "connecting");
      await identify();
      if (listen) await startListening();
    } catch (e) {
      await shut();

      /* ONE RETRY, AND IT IS NOT SUPERSTITION.

         Reloading the page kills the serial polling loop in the middle
         of a transfer, and the reply to that transfer is still sitting
         in the endpoint when the new page opens the board. The new
         page's first command reads it, finds an answer to a question it
         never asked, and dies with something like "Bad response for
         8 -> 17" - which names neither the cause nor anything a teacher
         could act on.

         Reading that stale packet is also what clears it. So the first
         attempt is the one that takes the hit and the second finds a
         clean pipe. Children reload constantly; without this, a reload
         could leave a board that needs unplugging to come back, in the
         middle of a lesson. */
      if (attempt < 2) {
        console.warn("[board] first connect failed, resetting the board", e);
        at("clearing the line");

        /* A RESET, AND THEN A NEW HANDLE FOR IT.

           The desync is not a packet we can skip past. The replies are
           one behind for good: command 8 is handed command 17's answer,
           command 9 gets 8's, and so on for ever, so retrying the same
           connection just stays one behind. The only thing that empties
           the endpoint is resetting the device.

           Resetting makes the board re-enumerate, which quietly kills
           the handle we are holding - every call on it from then on
           fails with "the device was disconnected", which looks exactly
           like a child pulling the cable out. So the handle is thrown
           away too and a fresh one fetched from getDevices(). Doing one
           without the other is worse than doing neither. */
        try { await within(3000, device.reset(), "the reset"); }
        catch (e2) { console.warn("[board] reset", e2); }
        await wait(900);                       // let it come back up

        try {
          const again = (await navigator.usb.getDevices())
            .filter(d => d.vendorId === MICROBIT_VENDOR);
          if (again.length) device = again[0];
        } catch (e3) { console.warn("[board] re-find", e3); }

        return await open(listen, attempt + 1);
      }

      failed(e);
      onSay("The micro:bit will not answer. Unplug the cable, plug it back in, " +
            "and press \u201cPlug my micro:bit in\u201d - that clears it every time.");
      onState(false);
      return false;
    }
    onState(true);
    if (listen) onSay("Connected. Tilt the board and the diver should swim.");
    return true;
  }

  /* ----------------------------------------------------- what the page
     gets to call. Each one takes the lock, so they cannot overlap. */

  return {
    get connected() { return !!link; },
    get identity() { return identity; },

    describe() { return identity || "no board"; },

    /* Tell the board what the child built. See writeAll() above. */
    write,
    writeAll,

    /* Stop the polling loop, synchronously, with no awaiting. Called
       from beforeunload, where a promise would never be given the
       chance to settle. */
    quiet() { if (link && listening) { listening = false; link.stopSerialRead(); } },

    /* ALREADY ALLOWED ONCE? THEN NO DIALOG. The browser remembers a
       micro:bit a child has allowed, and hands it back from
       getDevices() with no chooser and no click, so on the second
       lesson the board is simply there when the page opens.

       This is not a nicety. The chooser is a native dialog and can only
       be opened by a real click on a real button, so without this the
       page cannot pick the board up again by itself after a reload -
       and a class of nine-year-olds reloads a lot. */
    reopen() {
      return only(async () => {
        if (link || !canDoUsb() || !window.DAPjs) return false;
        let known = [];
        try { known = await navigator.usb.getDevices(); } catch (e) { return false; }
        const mb = known.filter(d => d.vendorId === MICROBIT_VENDOR);
        if (!mb.length) return false;
        device = mb[0];
        return await open(true);
      });
    },

    connect() {
      return only(async () => {
        if (link) return true;
        if (!canDoUsb()) {
          onSay("This browser cannot talk to a micro:bit over USB. Use Chrome or Edge.");
          return false;
        }
        if (!window.DAPjs) {
          onSay("The USB library did not load. Check vendor/dap.umd.js is beside this page.");
          return false;
        }
        try {
          at("asking you to pick the micro:bit");
          device = await navigator.usb.requestDevice({ filters: [{ vendorId: MICROBIT_VENDOR }] });
        } catch (e) {
          /* the chooser being dismissed is not worth shouting about */
          onSay("No micro:bit picked. Press the button and choose it from the list. " +
                "If the list is empty, try the other end of the cable, or another " +
                "cable - a surprising number of them only carry power.");
          return false;
        }
        return await open(true);
      });
    },

    disconnect() {
      return only(async () => {
        await shut();
        onState(false);
        onSay("Unplugged.");
      });
    },

    /* SEND A PROGRAM TO THE BOARD.

       Stops the listening and waits before flashing, per the rules at
       the top. Then takes the connection down and brings it back up,
       because the board reboots as it comes out of flashing, and a
       connection that listened through a reboot gets half a line of
       rubbish and then silence. */
    send(url, name) {
      return only(async () => {
        if (!link) {
          onSay("No micro:bit connected yet - press the green send button.");
          return false;
        }
        if (identity && identity.version === "V1") {
          onSay("That is a micro:bit V1 and this program is built for a V2. " +
                "Swap the board for one with a gold logo and a speaker.");
          return false;
        }

        let buffer;
        try {
          at("fetching " + name);
          const res = await fetch(url);
          if (!res.ok) throw new Error("could not read " + url + " (" + res.status + ")");
          buffer = await res.arrayBuffer();
          if (buffer.byteLength < 1000) {
            throw new Error("that file is only " + buffer.byteLength + " bytes");
          }
          console.log("[board] sending", name, buffer.byteLength, "bytes");
        } catch (e) { failed(e); return false; }

        /* FLASH ON A CONNECTION THAT HAS NEVER LISTENED.

           Stopping the polling loop is not enough, and this is the
           subtle half of the problem described at the top of the file.
           A serial poll is a command like any other: it has been sent,
           and its reply is on its way back. stopSerialRead stops the
           NEXT poll; it cannot un-send the one already in the air. So
           the flash's first command - "open the flash" - reads that
           stale serial reply as its own answer, finds a byte that is
           not zero where the status should be, and gives up with
           "Flash error". Which is what it did, every time, and the
           error names the wrong thing entirely.

           Waiting longer does not fix it reliably; the reply may be
           blocked behind a read that only returns when the board next
           says something, which could be never. The fix is to stop
           trying to clean the pipe and to throw it away: drop the
           connection completely, open a brand-new one, flash on that
           while nothing else is talking, then drop that too and open a
           third to listen on. A fresh connection has no stale replies
           in it by definition.

           Three connections for one button-press sounds wasteful. It
           costs about a second, it is the only version of this that
           works every time, and it is why the Diver program can be on
           a child's board ten seconds after they sit down. */
        try {
          at("clearing the line");
          await shut();

          if (!await open(false)) return false;        // fresh, silent

          at("sending " + name + " - do not unplug it");
          await link.flash(buffer);

          /* START IT. A flash writes the program; it does not
             necessarily run it. Without this the board can sit dark
             with the new program on it, which a child reads as a
             failed send - and then presses the button again. */
          at("restarting the board");
          try { await within(4000, link.reset(), "restarting the board"); }
          catch (e2) { console.warn("[board] reset after flash", e2); }

          await shut();
          await wait(SETTLE);
          if (!await open(true)) return false;         // fresh, listening

          if (onProgress) onProgress(0);
          onSay(name + " is on your micro:bit. Press its buttons - they light up here.");
          return true;
        } catch (e) {
          failed(e);
          if (onProgress) onProgress(0);
          onSay("Stopped while " + step + ". You can still get " + name + " onto the " +
                "board the old way: use the download link, then drag the file onto " +
                "the MICROBIT drive.");
          /* the connection is in an unknown state after a half-finished
             flash, so it is torn down rather than left to fail oddly
             later on */
          await shut();
          onState(false);
          return false;
        }
      });
    }
  };
}
