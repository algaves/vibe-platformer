package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test, equal = harness.test, harness.equal
require('love_stub')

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
    return new(Entity, new(Vector2, x, y), new(Vector2, 24, 48), 2000, 100, { 1, 1, 1 })
end

local function level(width, height)
    return { width = width, height = height, tileSize = 30, spawn = new(Vector2, 45, 0), tiles = {} }
end

local function step(entity, system, map, tiles)
    return update.processEntityFromWorld(1 / 60, entity, new(Vector2, 0, 0), idle, system, map, tiles)
end

test('falling below the level returns the player to its spawn point', function()
    local map = level(40, 2)
    local entity = player(500, 61)
    entity.jumpGravity = 900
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

harness.done()
