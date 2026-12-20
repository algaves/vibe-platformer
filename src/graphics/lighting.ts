import type { Image, Shader } from 'love.graphics';
import RGB from '@/types/color';

/* 2D lighting with normal maps. */

export interface Light {
    x: number;
    y: number;
    readonly color: RGB;
    /** Distance at which it no longer lights anything. */
    readonly radius: number;
}

export const MAX_LIGHTS = 8;
/** How far the lights float over the scene, in world pixels. */
const LIGHT_HEIGHT = 45;

/*
 * A mirrored sprite has its texture coordinates running against the screen, so
 * its normals are turned over too. Dividing by the screen derivative keeps this
 * true on the screen and on canvases, whose y axes differ.
 */
const code = `
#define LIGHTS ${MAX_LIGHTS}
uniform Image normalMap;
uniform vec3 lightPosition[LIGHTS];
uniform vec3 lightColor[LIGHTS];
uniform float lightRadius[LIGHTS];
uniform vec3 ambient;

vec4 effect(vec4 color, Image tex, vec2 uv, vec2 screen)
{
    vec4 base = Texel(tex, uv) * color;
    vec3 normal = normalize(Texel(normalMap, uv).rgb * 2.0 - 1.0);
    normal.x *= sign(dFdx(uv.x) / dFdx(screen.x));
    normal.y *= sign(dFdy(uv.y) / dFdy(screen.y));

    vec3 total = ambient;
    for (int i = 0; i < LIGHTS; i++) {
        vec3 toLight = lightPosition[i] - vec3(screen, 0.0);
        float reach = clamp(1.0 - length(toLight.xy) / lightRadius[i], 0.0, 1.0);
        total += lightColor[i] * reach * max(dot(normal, normalize(toLight)), 0.0);
    }
    return vec4(base.rgb * total, base.a);
}
`;

/** The `count` lights whose reach is closest to a point. */
export function nearestLights(
    lights: Light[],
    x: number,
    y: number,
    count = MAX_LIGHTS
): Light[] {
    const gap = (light: Light) =>
        Math.sqrt((light.x - x) ** 2 + (light.y - y) ** 2) - light.radius;

    return [...lights].sort((a, b) => gap(a) - gap(b)).slice(0, count);
}

export class Lighting {
    private readonly shader: Shader = love.graphics.newShader(code);

    /**
     * Lights what is drawn until `stop`. Call it with the camera in place:
     * the lights and the focus are in world pixels.
     */
    apply(lights: Light[], ambient: RGB, focusX: number, focusY: number) {
        const chosen = nearestLights(lights, focusX, focusY);
        const [originX] = love.graphics.transformPoint(0, 0);
        const [unitX] = love.graphics.transformPoint(1, 0);
        const scale = unitX - originX;
        const positions: [number, number, number][] = [];
        const colors: RGB[] = [];
        const radii: number[] = [];

        for (let i = 0; i < MAX_LIGHTS; i++) {
            const light = chosen[i];

            if (light) {
                const [x, y] = love.graphics.transformPoint(light.x, light.y);

                positions.push([x, y, LIGHT_HEIGHT * scale]);
                colors.push(light.color);
                radii.push(light.radius * scale);
            } else {
                // An unused slot: black, and no division by zero.
                positions.push([0, 0, 1]);
                colors.push([0, 0, 0]);
                radii.push(1);
            }
        }

        love.graphics.setShader(this.shader);
        this.shader.send('lightPosition', ...positions);
        this.shader.send('lightColor', ...colors);
        this.shader.send('lightRadius', ...radii);
        this.shader.send('ambient', ambient);
    }

    /** The normal map of the image drawn next, laid out like it. */
    useNormalMap(image: Image) {
        this.shader.send('normalMap', image);
    }

    stop() {
        love.graphics.setShader();
    }
}
