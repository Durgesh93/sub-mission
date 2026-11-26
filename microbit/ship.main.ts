/**
 * SURFACE SHIP - the rescue ship for
 * "Escape the Sunken Submarine".
 *
 * Put this on a micro:bit, run it on a battery pack and leave
 * it at the front of the room for the whole lesson. It calls
 * the third digit down to the submarine over and over.
 *
 * The tick on its screen is not decoration: it is how you
 * tell at a glance that the ship is still alive. If a team's
 * radio code is right and nothing arrives, look at the front
 * of the room first.
 *
 * TWO WAYS IT CALLS, and they do not get in each other's way.
 *
 * The FOREVER loop is the one that matters. A ship that only
 * called when a teacher pressed a button would make the
 * teacher the bottleneck: twenty children all reach chapter 3
 * at different moments, and the one who is thirty seconds
 * behind would sit in front of a correct program watching
 * nothing happen. A radio calls whether anyone is listening,
 * which is the whole idea the chapter is teaching.
 *
 * BUTTON A sends one extra call, straight away, for when you
 * are standing at a child's desk and do not want to wait a
 * second for the next one. It deliberately draws nothing on
 * this screen - the forever loop owns the display, and two
 * things fighting over it would only flicker. The feedback
 * you want is on the CHILD'S board anyway: press A, and their
 * number appears in their hand.
 *
 * Do not want one of them? Delete it. The other works alone.
 */

radio.setGroup(7)

// One extra call, now. Shows nothing here on purpose.
input.onButtonPressed(Button.A, function () {
    radio.sendNumber(5)
})

basic.forever(function () {
    radio.sendNumber(5)
    basic.showIcon(IconNames.Yes)
    basic.pause(500)
    basic.clearScreen()
    basic.pause(500)
})
