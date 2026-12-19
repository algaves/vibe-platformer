-- Movement must not depend on the frame rate.
package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test = harness.test
require('love_stub')

local lualib = require('lualib_bundle')
local collision = require('collision')
local update = require('dynamic.update')
local Entity = require('dynamic.entities.DynamicEntity').default
local Tile = require('dynamic.tile').Tile

local new = lualib.__TS__New
local Vector2 = collision.Vector2

local FLOOR = 600
local map = { width = 100, height = 100, tileSize = 30, spawn = new(Vector2, 0, 0), tiles = {} }

local function scene(startY)
    local system = new(collision.LinearCollision)
    for column = 0, 40 do
        system:add(new(Tile, new(Vector2, column * 30, FLOOR), new(Vector2, 30, 30), 1, { 1, 1, 1 }))
    end
    local entity = new(Entity, new(Vector2, 90, startY), new(Vector2, 24, 48), { 1, 1, 1 })
    return entity, system
end

local function run(entity, system, fps, seconds, direction, jumping, each)
    local input = { id = 0, direction = direction, jumping = jumping, running = false, scratch = false }
    for _ = 1, math.floor(fps * seconds + 0.5) do
        update.processEntityFromWorld(1 / fps, entity, input, system, map, {})
        if each then
            each(entity)
        end
    end
end

local function measure(fps)
    local entity, system = scene(FLOOR - 48)
    run(entity, system, fps, 0.5, 0, false)
    local rest, highest = entity.y, entity.y
    run(entity, system, fps, 1, 0, true, function(e)
        highest = math.min(highest, e.y)
    end)
    run(entity, system, fps, 1, 0, false)
    local startX = entity.x
    run(entity, system, fps, 1, 1, false)
    local distance = entity.x - startX
    run(entity, system, fps, 1, 0, false)
    return rest - highest, distance, entity.velocity.x
end

local function near(actual, expected, tolerance, message)
    assert(math.abs(actual - expected) <= tolerance,
        string.format('%s: expected %.1f +/- %.1f, got %.1f', message, expected, tolerance, actual))
end

test('jump height and run distance match at 30, 60 and 144 FPS', function()
    local height, distance = measure(60)
    near(height, 135, 3, 'jump height at 60')
    for _, fps in ipairs({ 30, 144 }) do
        local h, d, speed = measure(fps)
        near(h, height, 6, 'jump height at ' .. fps)
        near(d, distance, 6, 'distance at ' .. fps)
        harness.equal(speed, 0, 'speed after stopping')
    end
end)

test('a long fall with slow frames does not pass through the floor', function()
    local entity, system = scene(-2000)
    run(entity, system, 5, 30, 0, false)
    near(entity.y, FLOOR - 48, 0.001, 'y')
    assert(entity.isGround, 'should be on the ground')
end)

test('wall slide holds, slides while jump is held, and jumps once away', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        local system = new(collision.LinearCollision)
        for row = 0, 40 do
            system:add(new(Tile, new(Vector2, 120, row * 30), new(Vector2, 30, 30), 4, { 1, 1, 1 }))
        end
        local entity = new(Entity, new(Vector2, 96, 300), new(Vector2, 24, 48), { 1, 1, 1 })

        run(entity, system, fps, 0.5, 1, false)
        assert(entity.isSlipping, 'slipping at ' .. fps)
        local y = entity.y
        run(entity, system, fps, 1, 1, false)
        near(entity.y, y, 1, 'held on the wall at ' .. fps)
        run(entity, system, fps, 1, 1, true)
        near(entity.y - y, 44, 3, 'slide with jump held at ' .. fps)
        y = entity.y
        run(entity, system, fps, 0.3, -1, true)
        assert(entity.y < y - 60, 'wall jump at ' .. fps)
    end
end)

harness.done()
