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

local function wallScene()
    local system = new(collision.LinearCollision)
    for row = 0, 60 do
        system:add(new(Tile, new(Vector2, 120, row * 30), new(Vector2, 30, 30), 4, { 1, 1, 1 }))
    end
    return new(Entity, new(Vector2, 90, 300), new(Vector2, 24, 48), { 1, 1, 1 }), system
end

test('walls: slide only while pushing, and jump away on a new press', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = wallScene()
        run(entity, system, fps, 0.5, 1, false)
        assert(entity.isSlipping, 'slipping at ' .. fps)
        local y = entity.y
        run(entity, system, fps, 1, 1, false)
        near(entity.y - y, 80, 4, 'slide speed at ' .. fps)

        y = entity.y
        run(entity, system, fps, 0.3, 0, false)
        assert(not entity.isSlipping and entity.y - y > 60, 'free fall after release at ' .. fps)

        entity, system = wallScene()
        run(entity, system, fps, 0.5, 1, false)
        y = entity.y
        local x = entity.x
        run(entity, system, fps, 0.2, 1, true)
        assert(entity.x < x - 10, 'kicked away at ' .. fps)
        assert(entity.y < y - 40, 'jumped up at ' .. fps)

        entity, system = wallScene()
        run(entity, system, fps, 0.2, 1, true)
        run(entity, system, fps, 0.5, 1, true)
        assert(entity.isSlipping and entity.x == 96, 'holding jump does not wall jump at ' .. fps)
    end
end)

test('the demo chimney can be climbed, collecting its three coins', function()
    local demo = require('dynamic.level').demoLevel
    local tileType = require('dynamic.tiles').tileType
    for _, fps in ipairs({ 30, 60, 144 }) do
        local system, tiles = new(collision.LinearCollision), {}
        for i, id in ipairs(demo.tiles) do
            if id > 0 then
                local x, y = (i - 1) % demo.width, math.floor((i - 1) / demo.width)
                local tile = new(Tile, new(Vector2, x * 30, y * 30), new(Vector2, 30, 30), id, tileType(id).color)
                system:add(tile)
                tiles[#tiles + 1] = tile
            end
        end
        local entity = new(Entity, new(Vector2, 63, 432), new(Vector2, 24, 48), { 1, 1, 1 })
        local direction, jumping, highest = -1, false, entity.y
        for _ = 1, fps * 8 do
            local onWall = not entity.isGround and entity.wallTime > 0 and entity.wallSide == direction
            if entity.isGround then
                jumping = true
            elseif onWall and entity.velocity.y > -100 and entity.y < 320 then
                -- Release for one frame, then press again and head for the other wall.
                if jumping then
                    jumping = false
                else
                    jumping = true
                    direction = -direction
                end
            end
            local input = { id = 0, direction = direction, jumping = jumping, running = false, scratch = false }
            update.processEntityFromWorld(1 / fps, entity, input, system, demo, tiles)
            highest = math.min(highest, entity.y)
        end
        assert(highest < 30, 'highest y at ' .. fps .. ': ' .. highest)
        for _, tile in ipairs(tiles) do
            assert(tile.id ~= 3 or tile.x >= 120, 'coin left in the chimney at ' .. fps)
        end
    end
end)

-- A row of `id` tiles at y = 300, under or over a player.
local function row(id, y)
    local system = new(collision.LinearCollision)
    for column = -20, 40 do
        system:add(new(Tile, new(Vector2, column * 30, y or 300), new(Vector2, 30, 30), id, { 1, 1, 1 }))
    end
    local entity = new(Entity, new(Vector2, 90, 252), new(Vector2, 24, 48), { 1, 1, 1 })
    return entity, system
end

local function drop(entity, system, fps)
    for _ = 1, fps do
        local input = { id = 0, direction = 0, jumping = false, running = false, scratch = true }
        update.processEntityFromWorld(1 / fps, entity, input, system, map, {})
    end
end

test('one-way platforms: jump through from below, stand on top, drop with down', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = row(5)
        run(entity, system, fps, 0.5, 1, false)
        near(entity.y, 252, 0.01, 'standing at ' .. fps)
        assert(entity.isGround, 'grounded at ' .. fps)
        drop(entity, system, fps)
        assert(entity.y > 330, 'dropped at ' .. fps)

        entity, system = row(5, 200)
        entity.y = 252
        for column = 0, 10 do
            system:add(new(Tile, new(Vector2, column * 30, 300), new(Vector2, 30, 30), 1, { 1, 1, 1 }))
        end
        run(entity, system, fps, 0.2, 0, false)
        run(entity, system, fps, 1.5, 0, true)
        run(entity, system, fps, 0.5, 0, false)
        near(entity.y, 152, 0.01, 'landed on the platform at ' .. fps)
    end
end)

test('trampolines launch to the same height at any frame rate', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = row(6)
        entity.y = 150
        local landed, highest, launches = false, math.huge, 0
        run(entity, system, fps, 1.2, 0, false, function(e)
            landed = landed or e.velocity.y < -800
            if e.bounced then
                launches = launches + 1
            end
            if landed then
                highest = math.min(highest, e.y)
            end
        end)
        near(252 - highest, 180, 8, 'bounce height at ' .. fps)
        assert(launches >= 1 and launches < 4, 'trampoline reported at ' .. fps)
    end
end)

test('spikes send the player back to the spawn point', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = row(7)
        entity.y = 200
        local respawned = false
        run(entity, system, fps, 0.4, 0, false, function(e)
            respawned = respawned or (e.x == 0 and e.y == 0)
        end)
        assert(respawned, 'respawned at ' .. fps)
    end
end)

-- Distance travelled in 3 s after releasing the key at full speed.
local function coast(id, fps)
    local entity, system = row(id)
    run(entity, system, fps, 1.5, 1, false)
    local x = entity.x
    run(entity, system, fps, 3, 0, false)
    return entity.x - x
end

test('ice keeps momentum', function()
    local expected = coast(8, 60)
    assert(expected > 200, 'ice distance: ' .. expected)
    near(coast(8, 30), expected, 8, 'ice at 30')
    near(coast(8, 144), expected, 8, 'ice at 144')
    assert(coast(1, 60) < 20, 'normal ground stops quickly')
end)

test('conveyors carry an idle player, and add no momentum of their own', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        for id, speed in pairs({ [9] = 120, [10] = -120 }) do
            local entity, system = row(id)
            run(entity, system, fps, 0.5, 0, false)
            local x = entity.x
            run(entity, system, fps, 1, 0, false)
            near(entity.x - x, speed, 3, 'drift at ' .. fps)
            harness.equal(entity.velocity.x, 0, 'momentum')
        end
    end
end)

-- A two tile wide column of `id` tiles from y = 0 to 600, with the player inside.
local function pool(id)
    local system = new(collision.LinearCollision)
    for r = 10, 19 do
        for c = 2, 4 do
            system:add(new(Tile, new(Vector2, c * 30, r * 30), new(Vector2, 30, 30), id, { 1, 1, 1 }))
        end
    end
    return new(Entity, new(Vector2, 90, 400), new(Vector2, 24, 48), { 1, 1, 1 }), system
end

local function act(entity, system, fps, seconds, keys, each)
    for _ = 1, math.floor(fps * seconds + 0.5) do
        local input = { id = 0, direction = 0, jumping = false, running = false, scratch = false }
        for key, value in pairs(keys) do
            input[key] = value
        end
        update.processEntityFromWorld(1 / fps, entity, input, system, map, {})
        if each then
            each(entity)
        end
    end
end

test('water slows the fall and can be swum out of', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = pool(11)
        act(entity, system, fps, 0.8, {})
        local y = entity.y
        act(entity, system, fps, 0.5, {})
        near(entity.y - y, 50, 3, 'sinking at ' .. fps)
        local highest = entity.y
        act(entity, system, fps, 3, { jumping = true }, function(e)
            highest = math.min(highest, e.y)
        end)
        assert(highest < 200, 'jumped out of the water at ' .. fps .. ': ' .. highest)
    end
end)

test('ladders are climbed with up and down, and left by jumping or walking', function()
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = pool(12)
        act(entity, system, fps, 0.1, { climb = -1, jumping = true })
        local y = entity.y
        act(entity, system, fps, 0.5, { climb = -1, jumping = true })
        near(entity.y - y, -75, 2, 'climbing at ' .. fps)
        y = entity.y
        act(entity, system, fps, 0.5, {})
        near(entity.y, y, 0.01, 'holding on at ' .. fps)
        act(entity, system, fps, 0.2, { climb = 1 })
        near(entity.y - y, 30, 2, 'climbing down at ' .. fps)

        y = entity.y
        act(entity, system, fps, 0.15, { hop = true, jumping = true })
        assert(entity.y < y - 40 and not entity.isClimbing, 'jumped off at ' .. fps)

        entity, system = pool(12)
        act(entity, system, fps, 0.2, { climb = -1, jumping = true })
        y = entity.y
        act(entity, system, fps, 0.6, { direction = 1 })
        assert(not entity.isClimbing and entity.y > y + 30, 'walked off at ' .. fps)
    end
end)

local MovingPlatform = require('dynamic.platforms').MovingPlatform
local movePlatforms = require('dynamic.platforms').movePlatforms

local systems = {
    linear = function()
        return new(collision.LinearCollision)
    end,
    grid = function()
        return new(require('broadphase.grid').GridCollision, 64)
    end,
    quadtree = function()
        local bounds = new(collision.Rect, new(Vector2, 0, 0), new(Vector2, 512, 512))
        return new(require('broadphase.quadtree').QuadTreeCollision, bounds)
    end,
}

local function platform(system, x1, y1, x2, y2)
    local item = new(MovingPlatform, {
        from = new(Vector2, x1, y1),
        to = new(Vector2, x2, y2),
        size = new(Vector2, 90, 30),
        speed = 90,
    }, { 1, 1, 1 })
    system:add(item)
    return item
end

local function ride(entity, system, items, fps, seconds, each)
    local input = { id = 0, direction = 0, jumping = false, running = false, scratch = false }
    for _ = 1, math.floor(fps * seconds + 0.5) do
        movePlatforms(1 / fps, items, entity, system, map)
        update.processEntityFromWorld(1 / fps, entity, input, system, map, {})
        if each then
            each(entity)
        end
    end
end

test('the player rides moving platforms without jitter', function()
    for name, create in pairs(systems) do
        for _, fps in ipairs({ 30, 60, 144 }) do
            for _, path in ipairs({ { 300, 300, 600, 300 }, { 300, 300, 300, 100 }, { 300, 100, 300, 300 } }) do
                local system = create()
                local item = platform(system, unpack(path))
                local entity = new(Entity, new(Vector2, path[1] + 30, path[2] - 48), new(Vector2, 24, 48), { 1, 1, 1 })
                -- Settle first: the platform starts moving before the player has landed.
                ride(entity, system, { item }, fps, 0.5)
                local offset = entity.x - item.x
                ride(entity, system, { item }, fps, 6, function(e)
                    near(e.y + e.height, item.y, 0.001, name .. ' height')
                    near(e.x - item.x, offset, 0.001, name .. ' offset')
                end)
            end
        end
    end
end)

test('platforms push the player, and respawn them when crushed', function()
    for name, create in pairs(systems) do
        local system = create()
        local item = platform(system, 0, 260, 300, 260)
        for column = 0, 12 do
            system:add(new(Tile, new(Vector2, column * 30, 300), new(Vector2, 30, 30), 1, { 1, 1, 1 }))
        end
        local entity = new(Entity, new(Vector2, 120, 252), new(Vector2, 24, 48), { 1, 1, 1 })
        ride(entity, system, { item }, 60, 1, function(e)
            assert(e.x >= item.x + item.width - 0.001, name .. ' clipped')
        end)
        assert(entity.x > 150, name .. ' pushed')

        system:add(new(Tile, new(Vector2, 240, 270), new(Vector2, 30, 30), 1, { 1, 1, 1 }))
        local respawned = false
        ride(entity, system, { item }, 60, 1.5, function(e)
            respawned = respawned or e.x == 0
        end)
        assert(respawned, name .. ' crushed')
    end
end)

test('the demo level uses every tile type and spawns in open space', function()
    local demo = require('dynamic.level').demoLevel
    harness.equal(#demo.tiles, demo.width * demo.height, 'tile count')
    local used = {}
    for i, id in ipairs(demo.tiles) do
        assert(id >= 0, 'unknown character at ' .. i)
        used[id] = true
        local x, y = (i - 1) % demo.width * 30, math.floor((i - 1) / demo.width) * 30
        local spawn = demo.spawn
        local overlaps = x < spawn.x + 24 and x + 30 > spawn.x and y < spawn.y + 48 and y + 30 > spawn.y
        assert(not (overlaps and id > 0), 'spawn is blocked')
    end
    used[13] = true -- Moving platforms are not in the tile array.
    for id = 1, 14 do
        assert(used[id], 'tile ' .. id .. ' is missing')
    end
    assert(#demo.platforms > 0, 'no moving platforms')
end)

test('the player clip follows what the player does at any frame rate', function()
    local playerClip = require('dynamic.player').playerClip
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = scene(FLOOR - 48)
        entity.x = 600
        run(entity, system, fps, 0.3, 0, false)
        run(entity, system, fps, 0.3, 0, false, function(e)
            harness.equal(playerClip(e), 'idle', 'standing at ' .. fps)
        end)
        run(entity, system, fps, 0.3, -1, false)
        run(entity, system, fps, 0.3, -1, false, function(e)
            harness.equal(playerClip(e), 'walk', 'running at ' .. fps)
        end)
        harness.equal(entity.facing, -1, 'facing left')
        run(entity, system, fps, 0.5, 0, false)
        harness.equal(entity.facing, -1, 'still facing left when stopped')
        run(entity, system, fps, 0.1, 0, true)
        harness.equal(playerClip(entity), 'jump', 'jumping at ' .. fps)
        update.respawn(entity, map)
        harness.equal(playerClip(entity), 'hit', 'respawned')
    end
end)

test('running is faster than walking, with its own clip, at any frame rate', function()
    local playerClip = require('dynamic.player').playerClip
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = scene(FLOOR - 48)
        entity.x = 100
        local input = { id = 0, direction = 1, jumping = false, running = true, scratch = false }
        for _ = 1, fps do
            update.processEntityFromWorld(1 / fps, entity, input, system, map, {})
        end
        near(entity.velocity.x, 480, 1, 'run speed at ' .. fps)
        harness.equal(playerClip(entity), 'run', 'clip at ' .. fps)
        input.running = false
        for _ = 1, fps do
            update.processEntityFromWorld(1 / fps, entity, input, system, map, {})
        end
        near(entity.velocity.x, 1000 / 3, 1, 'walk speed at ' .. fps)
        harness.equal(playerClip(entity), 'walk', 'clip at ' .. fps)
    end
end)

test('blocks break only when hit from below', function()
    local Debris = require('dynamic.debris').Debris
    for _, fps in ipairs({ 30, 60, 144 }) do
        local entity, system = scene(FLOOR - 48)
        local block = new(Tile, new(Vector2, 90, FLOOR - 120), new(Vector2, 30, 30), 14, { 1, 1, 1 })
        system:add(block)
        local tiles = { block }
        local function frames(count, direction, jumping)
            local input = { id = 0, direction = direction, jumping = jumping, running = false, scratch = false }
            local broke = 0
            for _ = 1, count do
                update.processEntityFromWorld(1 / fps, entity, input, system, map, tiles)
                broke = broke + (entity.broken and 1 or 0)
            end
            return broke
        end

        -- Landing on it leaves it whole.
        entity.x, entity.y = 93, FLOOR - 200
        harness.equal(frames(fps, 0, false), 0, 'from above at ' .. fps)
        -- So does walking into its side.
        block.y = FLOOR - 30
        system:update(block)
        entity.x, entity.y = 40, FLOOR - 48
        harness.equal(frames(fps, 1, false), 0, 'from the side at ' .. fps)

        block.y = FLOOR - 120
        system:update(block)
        entity.x, entity.y = 93, FLOOR - 48
        entity.velocity.x = 0
        frames(1, 0, false)
        harness.equal(frames(math.floor(fps / 2), 0, true), 1, 'from below at ' .. fps)
        harness.equal(#tiles, 0, 'removed at ' .. fps)
        harness.equal(#system.items, 41, 'no collision left at ' .. fps)

        local debris = new(Debris, 0, 0, 30)
        for _ = 1, math.floor(fps * 0.5 + 0.5) do
            debris:update(1 / fps)
        end
        near(debris.pieces[1].y, 15 - 225 + 187.5, 0.01, 'same path at ' .. fps)
        assert(not debris.done, 'still flying at ' .. fps)
        debris:update(0.3)
        assert(debris.done, 'gone at ' .. fps)
    end
end)

harness.done()
