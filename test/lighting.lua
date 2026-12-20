-- Choosing lights, without drawing.
package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test = harness.test
require('love_stub')

local lighting = require('graphics.lighting')

local function light(x, radius)
    return { x = x, y = 0, radius = radius, color = { 1, 1, 1 } }
end

test('the lights that reach closest are chosen, nearest first', function()
    local lights = { light(500, 50), light(100, 50), light(900, 850), light(300, 50) }
    local chosen = lighting.nearestLights(lights, 0, 0, 3)
    harness.equal(#chosen, 3, 'count')
    harness.equal(chosen[1].x, 100, 'first')
    harness.equal(chosen[2].x, 900, 'a far light with a long reach')
    harness.equal(chosen[3].x, 300, 'third')
    harness.equal(lights[1].x, 500, 'the list is not reordered')
end)

test('there are at most eight lights', function()
    local lights = {}
    for i = 1, 12 do
        lights[i] = light(i, 10)
    end
    harness.equal(#lighting.nearestLights(lights, 0, 0), lighting.MAX_LIGHTS, 'count')
end)

harness.done()
