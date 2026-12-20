import type { GamepadAxis, GamepadButton } from 'love.joystick';

/** How far a stick has to be pushed to count. */
const DEADZONE = 0.5;

/** Whether any connected gamepad holds the button. */
export function isPadDown(button: GamepadButton): boolean {
    return love.joystick
        .getJoysticks()
        .some((pad) => pad.isGamepad() && pad.isGamepadDown(button));
}

/** -1, 0 or 1: the side any stick is pushed towards on an axis. */
export function padAxis(axis: GamepadAxis): number {
    let side = 0;

    love.joystick.getJoysticks().forEach((pad) => {
        if (pad.isGamepad()) {
            const value = pad.getGamepadAxis(axis);

            if (Math.abs(value) > DEADZONE) {
                side = value > 0 ? 1 : -1;
            }
        }
    });

    return side;
}
