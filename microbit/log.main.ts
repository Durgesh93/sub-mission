/**
 * CAPTAIN'S LOG - challenge 1 of
 * "Escape the Sunken Submarine".
 *
 * It shows a question mark and brushes off every button it is
 * given. Only a SHAKE gets the first digit out of it.
 *
 * IT ALSO SAYS WHAT IS ON ITS SCREEN, down the USB cable, so
 * the game can show the same thing big enough for the whole
 * group to read over one child's shoulder:
 *
 *     P .###.#...#..##........#..   the 25 lights, row by row
 *     T NOT ME                        a word it is scrolling
 *     N 3                             a number it is showing
 *
 * The question mark comes back after every message, so the
 * board never looks dead to the next team who picks it up.
 */

/**
 * Put the question mark up, and say so.
 */
function ask() {
    serial.writeLine("P .###.#...#..##........#..")
    basic.showLeds(`
        . # # # .
        # . . . #
        . . # # .
        . . . . .
        . . # . .
        `)
}

input.onButtonPressed(Button.A, function () {
    serial.writeLine("T NOT ME")
    basic.showString("NOT ME")
    ask()
})

input.onButtonPressed(Button.B, function () {
    serial.writeLine("T TRY AGAIN")
    basic.showString("TRY AGAIN")
    ask()
})

input.onButtonPressed(Button.AB, function () {
    serial.writeLine("T SHAKE THINGS UP")
    basic.showString("SHAKE THINGS UP")
    ask()
})

input.onGesture(Gesture.Shake, function () {
    serial.writeLine("N 3")
    basic.showNumber(3)
})

serial.redirectToUSB()
serial.setBaudRate(BaudRate.BaudRate115200)
ask()
