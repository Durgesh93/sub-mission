/**
 * DIVER - the program that lets your micro:bit play
 * "Escape the Sunken Submarine".
 *
 * Tilt the board and the diver swims. Press A and the diver
 * searches whatever they are standing next to.
 *
 * It says what you are doing down the USB cable, one short
 * line at a time, and the game is listening:
 *
 *     L 1  tilted left        L 0  level again
 *     R 1  tilted right       U 1  tilted away from you
 *     D 1  tilted towards you
 *     A 1  button A pressed   B 1  button B pressed
 *     G 1  logo touched       S 1  shaken
 *
 * EVERYTHING YOU DO ON THE BOARD SHOWS ON THE SCREEN. A, B,
 * the logo and a shake all light up up there, so the whole
 * class can see whose board just did something.
 *
 * ADD YOUR OWN BLOCKS INSIDE THE HANDLERS THAT ARE ALREADY
 * HERE - drop "change count by 1" into "on button B pressed",
 * underneath the line that is in it. Do not make a SECOND
 * "on button B pressed": a micro:bit only allows one, and the
 * new one would throw the old one away and stop the game
 * seeing your presses.
 *
 * Press A once for every fish you catch. The board counts
 * them and shows the number, and so does the big counter on
 * the screen. That number is your second digit.
 *
 * THE GAME CAN TALK BACK. The cable goes both ways, so when
 * you press "send my program" in the game, the game tells
 * this board what you built:
 *
 *     G 7     tune the radio to group 7
 *     H 1     show numbers that arrive (H 0 = do not)
 *     M ....# draw these 25 squares on the screen
 *
 * That is why the program you build on the screen makes THIS
 * board do something. Nothing is pretending.
 */

let fish = 0
fish = 0
let showNumbers = 0
let line = ""
let kind = ""
let spot = 0
let names = ["L", "R", "U", "D"]
let was = [0, 0, 0, 0]
let x = 0
let y = 0

/**
 * Say which way we are tilted, but only when it changes.
 * Saying it sixty times a second would work and would flood
 * the cable; a line means "this just changed".
 */
function send(which: number, on: boolean) {
    let now = 0
    if (on) {
        now = 1
    }
    if (was[which] != now) {
        was[which] = now
        serial.writeLine("" + names[which] + " " + now)
    }
}

// CHAPTER 2 - THE FISH COUNTER.
//
// Press A once for every fish you find. The number goes up by
// one and your micro:bit shows it, so you can always see your
// count without asking anybody.
//
// It stops at 10, because there are nowhere near that many
// fish - if you get past 10 you have counted something twice,
// and it starts again from 0 so you can have another go.
//
// SHAKE THE BOARD to set it back to 0 at any time.
input.onButtonPressed(Button.A, function () {
    fish += 1
    if (fish > 10) {
        fish = 0
    }
    basic.showNumber(fish)
    serial.writeLine("A 1")
    serial.writeLine("A 0")
})

input.onButtonPressed(Button.B, function () {
    serial.writeLine("B 1")
    serial.writeLine("B 0")
})

input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    serial.writeLine("G 1")
    serial.writeLine("G 0")
})

// Start the fish count again from nothing.
input.onGesture(Gesture.Shake, function () {
    fish = 0
    basic.showNumber(fish)
    serial.writeLine("S 1")
    serial.writeLine("S 0")
})

// CHAPTER 3. The rescue ship's code arrives here - but ONLY if the
// radio is listening on the right group, and this program does not set
// one. That is your job:
//
//   in "on start"  ->  radio set group 7
//   in here        ->  show number receivedNumber
//
// Add your blocks INSIDE this handler, under the line that is already
// in it. A second "on radio received" would throw this one away and
// the game would stop seeing the code.
radio.onReceivedNumber(function (receivedNumber) {
    serial.writeLine("N " + receivedNumber)
    if (showNumbers == 1) {
        basic.showNumber(receivedNumber)
    }
})

// THE GAME TELLING THIS BOARD WHAT YOU BUILT.
//
// One short line at a time, the same way this board talks to
// the game. The board does what the line says and nothing
// else - it is the game's program running on real hardware.
serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    line = serial.readUntil(serial.delimiters(Delimiters.NewLine))
    kind = line.charAt(0)
    if (kind == "G") {
        // tune the radio, and TICK so you can see it arrive.
        //
        // Without the tick, setting the radio group looked exactly
        // like nothing happening: the screen stayed dark, and the only
        // thing that said the board had heard you was a sentence on
        // the computer. A tick is the board itself saying "got it".
        radio.setGroup(parseFloat(line.substr(2, 3)))
        basic.showIcon(IconNames.Yes)
        basic.pause(300)
        basic.clearScreen()
    } else if (kind == "H") {
        // show arriving numbers, or do not
        showNumbers = parseFloat(line.substr(2, 1))
    } else if (kind == "R") {
        // A CALL FROM THE RESCUE SHIP, down the cable.
        //
        // A laptop cannot transmit micro:bit radio - no browser can -
        // so when there is no second board being the ship at the front
        // of the room, the game is the ship and the cable is the
        // radio. It only ever sends this when the group YOUR blocks
        // set is the ship's group, so your program still decides
        // whether you hear anything. Flash Surface Ship onto a spare
        // board and the real radio works exactly the same way; this
        // handler and the radio one below do the identical thing.
        serial.writeLine("N " + parseFloat(line.substr(2, 4)))
        if (showNumbers == 1) {
            basic.showNumber(parseFloat(line.substr(2, 4)))
        }
    } else if (kind == "M") {
        // draw 25 squares: # is lit, . is dark
        for (let i = 0; i <= 24; i++) {
            spot = i + 2
            if (line.charAt(spot) == "#") {
                led.plot(i % 5, Math.idiv(i, 5))
            } else {
                led.unplot(i % 5, Math.idiv(i, 5))
            }
        }
    }
})

serial.redirectToUSB()
serial.setBaudRate(BaudRate.BaudRate115200)
basic.showIcon(IconNames.Yes)
basic.pause(500)
basic.clearScreen()

basic.forever(function () {
    x = input.acceleration(Dimension.X)
    y = input.acceleration(Dimension.Y)

    // The turning-on number and the turning-off number are not
    // the same on purpose. Held level, a real board wobbles
    // across any single line several times a second, and the
    // diver would shiver instead of swimming.
    if (x < -250) {
        send(0, true)
    } else if (x > -150) {
        send(0, false)
    }
    if (x > 250) {
        send(1, true)
    } else if (x < 150) {
        send(1, false)
    }
    if (y < -250) {
        send(2, true)
    } else if (y > -150) {
        send(2, false)
    }
    if (y > 250) {
        send(3, true)
    } else if (y < 150) {
        send(3, false)
    }

    basic.pause(25)
})
