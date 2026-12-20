-- Loading Tiled maps.
package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test = harness.test
require('love_stub')

local lualib = require('lualib_bundle')
local tiled = require('tilemap.tiled')
local level = require('dynamic.level')

local function map(changes)
    local result = {
        orientation = 'orthogonal',
        width = 3,
        height = 1,
        tilewidth = 64,
        tileheight = 64,
        tilesets = {
            {
                firstgid = 5,
                tiles = {
                    { id = 0, properties = { { name = 'type', value = 9 } } },
                    { id = 1, properties = { { name = 'type', value = 7 } } },
                },
            },
        },
        layers = {
            { type = 'tilelayer', name = 'game', data = { 5 + 0x80000000, 6, 99 } },
            {
                type = 'objectgroup',
                name = 'objects',
                objects = {
                    { name = 'spawn', x = 64, y = 128, width = 0, height = 0 },
                    {
                        name = 'platform',
                        x = 0,
                        y = 64,
                        width = 128,
                        height = 64,
                        properties = {
                            { name = 'speed', value = 60 },
                            { name = 'toX', value = 640 },
                            { name = 'toY', value = 64 },
                        },
                    },
                },
            },
        },
    }
    for key, value in pairs(changes or {}) do
        result[key] = value
    end
    return result
end

local function new(data)
    return lualib.__TS__New(tiled.Tilemap, data)
end

test('decodeGid separates the flip flags', function()
    local cell = tiled.decodeGid(7 + 0x80000000 + 0x40000000)
    harness.equal(cell.gid, 7, 'gid')
    harness.equal(cell.flipX, true, 'flipX')
    harness.equal(cell.flipY, true, 'flipY')
    harness.equal(tiled.decodeGid(7).flipX, false, 'plain flipX')
end)

test('a map becomes a level in world pixels', function()
    local result = level.loadLevel(new(map()))
    harness.equal(result.tiles[1], 10, 'a flipped right conveyor pushes left')
    harness.equal(result.tiles[2], 7, 'type property')
    harness.equal(result.tiles[3], 1, 'tile without a type is solid')
    harness.equal(result.spawn.x, 30, 'spawn x')
    harness.equal(result.spawn.y, 60, 'spawn y')
    local platform = result.platforms[1]
    harness.equal(platform.to.x, 300, 'platform to')
    harness.equal(platform.size.x, 60, 'platform width')
    harness.equal(platform.speed, 60, 'platform speed')
end)

test('unsupported maps are rejected', function()
    local cases = {
        { orientation = 'isometric' },
        { infinite = true },
        { tilesets = { { firstgid = 1, source = 'tiles.tsj' } } },
        { layers = { { type = 'tilelayer', name = 'game', data = 'eJxj' } } },
        { layers = { { type = 'group', name = 'folder' } } },
    }
    for i, changes in ipairs(cases) do
        assert(not pcall(new, map(changes)), 'case ' .. i)
    end
end)

test('the demo map is the size of the demo level', function()
    local demo = level.demoLevel
    harness.equal(demo.width, 40, 'width')
    harness.equal(demo.height, 18, 'height')
    harness.equal(#demo.art, 720, 'art')
    harness.equal(#demo.platforms, 2, 'platforms')
    assert(math.abs(demo.spawn.x - 213) < 0.001 and math.abs(demo.spawn.y - 432) < 0.001, 'spawn')
end)

test('a colour property loses its alpha', function()
    local color = tiled.parseColor('#80ff8000')
    harness.equal(color[1], 1, 'red')
    assert(math.abs(color[2] - 128 / 255) < 0.001, 'green')
    harness.equal(color[3], 0, 'blue')
end)

test('the night map has darkness, lights, coins and a free spawn', function()
    local night = level.nightLevel
    assert(night.ambient, 'ambient')
    assert(#night.lights > 8, 'lights')
    assert(not level.demoLevel.ambient and #level.demoLevel.lights == 0, 'the day level is not lit')
    local coins = 0
    for i, id in ipairs(night.tiles) do
        if id == 3 then
            coins = coins + 1
        end
        local x, y = (i - 1) % night.width * 30, math.floor((i - 1) / night.width) * 30
        local spawn = night.spawn
        local overlaps = x < spawn.x + 24 and x + 30 > spawn.x and y < spawn.y + 48 and y + 30 > spawn.y
        assert(not (overlaps and id > 0), 'spawn is blocked')
    end
    harness.equal(coins, 9, 'coins')
end)

test('every door has a lever, every lock a key, and enemies are known', function()
    local enemyTypes = require('dynamic.enemies').enemyTypes
    for label, data in pairs({ day = level.demoLevel, night = level.nightLevel }) do
        local levers, keys, needed, locks, enemies = {}, {}, {}, {}, 0
        for _, object in ipairs(data.objects) do
            if object.kind == 'lever' then
                levers[object.name] = true
            elseif object.kind == 'key' then
                keys[object.name] = true
            elseif object.kind == 'door' then
                needed[object.name] = true
            elseif object.kind == 'lock' then
                locks[object.name] = true
            elseif object.kind == 'enemy' then
                assert(enemyTypes[object.name], label .. ': unknown enemy')
                enemies = enemies + 1
            end
        end
        for name in pairs(needed) do
            assert(levers[name], label .. ': no lever for ' .. name)
        end
        for color in pairs(locks) do
            assert(keys[color], label .. ': no key for ' .. color)
        end
        assert(enemies >= 2, label .. ': enemies')
    end
end)

harness.done()
