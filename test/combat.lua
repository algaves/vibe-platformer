-- Enemies, weapons and interaction, at several frame rates.
package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test, equal = harness.test, harness.equal
require('love_stub')

local lualib = require('lualib_bundle')
local collision = require('collision')
local Tile = require('dynamic.tile').Tile
local World = require('dynamic.world').World

local new = lualib.__TS__New
local Vector2 = collision.Vector2
local rates = { 30, 60, 144 }
local idle = { id = 0, direction = 0, jumping = false, running = false, scratch = false }

-- A 20x5 room with a floor on the last row; the player stands at column 2.
local function world(objects, extra)
    local tiles = {}
    for i = 1, 100 do
        tiles[i] = i > 80 and 1 or 0
    end
    for index, id in pairs(extra or {}) do
        tiles[index] = id
    end
    return new(World, {
        width = 20,
        height = 5,
        tileSize = 30,
        spawn = new(Vector2, 60, 72),
        tiles = tiles,
        platforms = {},
        objects = objects,
    })
end

-- Cell of a column on the row above the floor.
local function cell(column)
    return 3 * 20 + column + 1
end

local function run(game, fps, seconds, each)
    for _ = 1, math.floor(fps * seconds + 0.5) do
        game:update(1 / fps, idle)
        if each then
            each()
        end
    end
end

local function enemy(kind, column)
    return { kind = 'enemy', name = kind, x = column * 30, y = 90, width = 0, height = 0 }
end

test('walkers turn at walls and ledges, fliers keep near home', function()
    for _, fps in ipairs(rates) do
        -- A wall at column 8, and no floor from column 14.
        local game = world({ enemy('slime', 11), enemy('fly', 17) }, {
            [cell(8)] = 1, [95] = 0, [96] = 0, [97] = 0, [98] = 0, [99] = 0, [100] = 0,
        })
        local slime, fly = game.enemies[1], game.enemies[2]
        local low, high, far = math.huge, -math.huge, 0
        run(game, fps, 12, function()
            low, high = math.min(low, slime.x), math.max(high, slime.x)
            far = math.max(far, math.abs(fly.x - 514))
        end)
        assert(low >= 270 and low < 272, 'stops at the wall at ' .. fps .. ': ' .. low)
        assert(high + slime.width <= 421 and high > 380, 'stops at the ledge at ' .. fps .. ': ' .. high)
        assert(far > 80 and far <= 90, 'flier range at ' .. fps .. ': ' .. far)
    end
end)

test('touching an enemy sends the player back to the spawn point', function()
    for _, fps in ipairs(rates) do
        local game = world({ enemy('slime', 6) })
        game.player.x = 150
        run(game, fps, 1.5)
        equal(game.player.x, 60, 'x at ' .. fps)
    end
end)

test('the sword defeats enemies and breaks blocks only in front', function()
    for _, fps in ipairs(rates) do
        local game = world({ enemy('slime', 3), enemy('slime', 0) }, { [cell(5) - 20] = 14 })
        game.player.facing = 1
        run(game, fps, 0.05)
        game.player.x = 68
        game:attack()
        game:update(1 / fps, idle)
        equal(game.enemies[1].alive, false, 'in front at ' .. fps)
        equal(game.enemies[2].alive, true, 'behind at ' .. fps)
        run(game, fps, 1)
        equal(#game.enemies, 1, 'the defeated one is gone at ' .. fps)

        local tiles = #game.tiles
        game.player.x = 122
        game:attack()
        game:update(1 / fps, idle)
        equal(#game.tiles, tiles - 1, 'block broken at ' .. fps)
        equal(#game.broken, 1, 'reported at ' .. fps)
    end
end)

test('balls fly the same arc, hit what they meet and have a cooldown', function()
    for _, fps in ipairs(rates) do
        local game = world({})
        game.player.facing = 1
        game:throwBall()
        game:throwBall()
        equal(#game.balls, 1, 'cooldown at ' .. fps)
        local ball = game.balls[1]
        for _ = 1, fps / 6 do
            ball:update(1 / fps)
        end
        assert(math.abs(ball.x - (67 + 70)) < 0.01 and math.abs(ball.y - 59) < 0.01, 'arc at ' .. fps)
        run(game, fps, 1)
        equal(#game.balls, 0, 'gone on the floor at ' .. fps)

        game = world({ enemy('snail', 9) }, { [cell(4) - 20] = 14 })
        local tiles = #game.tiles
        game.player.facing = 1
        game:throwBall()
        run(game, fps, 0.5)
        equal(#game.balls, 0, 'stopped by the block at ' .. fps)
        equal(#game.tiles, tiles - 1, 'block gone at ' .. fps)
        game:throwBall()
        run(game, fps, 1.5)
        equal(#game.enemies, 0, 'enemy hit at ' .. fps)
    end
end)

local function thing(kind, name, column, extra)
    local result = { kind = kind, name = name, x = column * 30, y = 90, width = 0, height = 0 }
    for key, value in pairs(extra or {}) do
        result[key] = value
    end
    return result
end

local function walk(game, fps, seconds)
    for _ = 1, math.floor(fps * seconds + 0.5) do
        game:update(1 / fps, { id = 0, direction = 1, jumping = false, running = false, scratch = false })
    end
end

test('a door blocks until its lever is pulled', function()
    for _, fps in ipairs(rates) do
        local game = world({
            thing('lever', 'gate', 2),
            thing('door', 'gate', 6, { y = 60, width = 30, height = 60 }),
        })
        walk(game, fps, 1)
        assert(game.player.right <= 180.01, 'blocked at ' .. fps)
        game.player.x = 60
        game:interact()
        walk(game, fps, 1)
        assert(game.player.x > 240, 'open at ' .. fps)
    end
end)

test('a key opens the lock of its colour, and a sign can be read', function()
    for _, fps in ipairs(rates) do
        local game = world({
            thing('lock', 'red', 8, { y = 60, width = 30, height = 60 }),
            thing('sign', nil, 2, { text = 'hello' }),
        })
        walk(game, fps, 1.5)
        assert(game.player.right <= 240.01, 'locked at ' .. fps)
        game.player.x = 60
        game:interact()
        equal(game.interaction.reading.text, 'hello', 'reading at ' .. fps)
        walk(game, fps, 0.5)
        equal(game.interaction.reading, nil, 'walked away at ' .. fps)

        game = world({
            thing('key', 'red', 4),
            thing('lock', 'red', 8, { y = 60, width = 30, height = 60 }),
        })
        walk(game, fps, 1.5)
        equal(game.interaction.keys[1], 'red', 'key at ' .. fps)
        assert(game.player.x > 270, 'unlocked at ' .. fps)
    end
end)

test('the night level: cellar, over the lock room, red key and its coin', function()
    local night = require('dynamic.level').nightLevel
    for _, fps in ipairs(rates) do
        local game = new(World, night)
        -- The route is what is tested, not the fighting.
        game.enemies = {}
        local player = game.player
        -- Holds the keys until `done`, for at most `seconds`.
        local function go(label, direction, jumping, done, seconds, down)
            for _ = 1, fps * (seconds or 3) do
                if done() then
                    return
                end
                game:update(1 / fps, { id = 0, direction = direction, jumping = jumping, running = false, scratch = down or false })
            end
            error(label .. ' at ' .. fps .. ': stuck at ' .. math.floor(player.x) .. ',' .. math.floor(player.y))
        end
        local function standing()
            return player.isGround
        end

        go('lever', 1, false, function() return player.x >= 240 end)
        game:interact()
        go('cellar coin', -1, false, function() return player.score == 1 end)
        go('to the spikes', 1, false, function() return player.x >= 285 end)
        go('jump', 1, true, function() return player.x >= 405 end)
        go('onto the lock room', 0, false, standing)
        assert(player.y < 345, 'on the roof at ' .. fps .. ': ' .. player.y)
        go('rise', 0, true, function() return player.y < 250 end)
        go('onto the planks', 0, false, standing)
        assert(math.abs(player.y - 312) < 1, 'on the planks at ' .. fps .. ': ' .. player.y)
        go('to the key', -1, true, function() return #game.interaction.keys == 1 end)
        -- Back down to the right of the lock room and in from that side.
        go('past the pillar', 1, false, function() return player.x >= 485 and player.isGround end, 6, true)
        go('lock', -1, false, function() return player.score >= 2 and player.x <= 430 end)
    end
end)

harness.done()
