package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test, equal = harness.test, harness.equal
local keys = require('love_stub')
local pads = love.joystick.pads

local lualib = require('lualib_bundle')
local collision = require('collision')
local update = require('dynamic.update')
local Entity = require('dynamic.entities.DynamicEntity').default
local Tile = require('dynamic.tile').Tile
local tileType = require('dynamic.tiles').tileType

local new = lualib.__TS__New
local Vector2 = collision.Vector2

local idle = { id = 0, direction = 0, jumping = false, running = false, scratch = false }

local function player(x, y)
    return new(Entity, new(Vector2, x, y), new(Vector2, 24, 48), { 1, 1, 1 })
end

local function level(width, height)
    return { width = width, height = height, tileSize = 30, spawn = new(Vector2, 45, 0), tiles = {} }
end

local function step(entity, system, map, tiles)
    return update.processEntityFromWorld(1 / 60, entity, idle, system, map, tiles)
end

test('falling below the level returns the player to its spawn point', function()
    local map = level(40, 2)
    local entity = player(500, 61)
    entity.velocity.y = 900
    entity = step(entity, new(collision.LinearCollision), map, {})
    equal(entity.x, 45, 'x')
    assert(entity.y < 1, 'y should be back at the top')
end)

test('collectible tiles are removed and scored once', function()
    local coin = new(Tile, new(Vector2, 0, 0), new(Vector2, 30, 30), 3, tileType(3).color)
    local system = new(collision.LinearCollision)
    system:add(coin)
    local tiles = { coin }
    local entity = step(player(0, 0), system, level(10, 10), tiles)
    equal(entity.score, 1, 'score')
    equal(#tiles, 0, 'tiles')
    equal(#system.items, 0, 'items')
end)

test('unknown tile ids are solid', function()
    equal(tileType(99).response, 'slide', 'response')
end)

local function clear()
    for key in pairs(keys) do
        keys[key] = nil
    end
    pads[1] = nil
end

local function pad(buttons, axes)
    return {
        isGamepad = function()
            return true
        end,
        isGamepadDown = function(_, button)
            return buttons[button] == true
        end,
        getGamepadAxis = function(_, axis)
            return axes[axis] or 0
        end,
    }
end

test('a gamepad moves, jumps, climbs and drops', function()
    clear()
    pads[1] = pad({ a = true, dpleft = true }, {})
    local input = update.readInputControl()
    equal(input.direction, -1, 'd-pad')
    equal(input.jumping, true, 'jump')
    equal(input.hop, true, 'hop off a ladder')

    pads[1] = pad({}, { leftx = 0.9, lefty = -0.9 })
    input = update.readInputControl()
    equal(input.direction, 1, 'stick')
    equal(input.climb, -1, 'stick up climbs')
    equal(input.jumping, false, 'stick up does not jump')

    pads[1] = pad({ dpdown = true }, {})
    input = update.readInputControl()
    equal(input.scratch, true, 'drop')
    equal(input.climb, 1, 'climb down')
    clear()
end)

test('a resting stick does nothing and the keyboard still works', function()
    clear()
    pads[1] = pad({}, { leftx = 0.3, lefty = -0.3 })
    local input = update.readInputControl()
    equal(input.direction, 0, 'direction')
    equal(input.climb, 0, 'climb')

    keys.up, keys.d = true, true
    input = update.readInputControl()
    equal(input.direction, 1, 'key right')
    equal(input.jumping, true, 'up key jumps')
    equal(input.climb, -1, 'up key climbs')
    clear()
end)

test('the view scales with the window without black bars', function()
    local viewport = require('utils.viewport').viewport
    local view = viewport(800, 600)
    equal(view.scale, 1, 'design size')
    view = viewport(1600, 1200)
    equal(view.scale, 2, 'double')
    equal(view.width, 800, 'same area')
    view = viewport(1920, 1080)
    equal(view.scale, 1.8, 'full HD')
    assert(view.width > 800 and view.height == 600, 'a wide window shows more')
end)

harness.done()
