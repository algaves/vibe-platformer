package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test, equal = harness.test, harness.equal

local lualib = require('lualib_bundle')
local collision = require('collision')

local new = lualib.__TS__New
local Rect, Vector2, Side = collision.Rect, collision.Vector2, collision.DirectionRect

local function rect(x, y, w, h)
    return new(Rect, new(Vector2, x, y), new(Vector2, w or 10, h or 10))
end

local function world(...)
    local system = new(collision.LinearCollision)
    for _, item in ipairs({ ... }) do
        system:add(item)
    end
    return system
end

local function move(system, item, x, y, filter)
    local result = system:move(new(Vector2, x, y), item, filter)
    return result[1], result[2]
end

test('free movement reaches the goal and leaves the item untouched', function()
    local item = rect(0, 0)
    local position, collisions = move(world(rect(100, 100)), item, 5, 3)
    equal(position.x, 5, 'x')
    equal(position.y, 3, 'y')
    equal(#collisions, 0, 'collisions')
    equal(item.x, 0, 'item x')
end)

test('slide stops at each side and reports it', function()
    local cases = {
        { 8, 0, rect(15, 0), 5, 0, Side.right },
        { -8, 0, rect(-15, 0), -5, 0, Side.left },
        { 0, 8, rect(0, 15), 0, 5, Side.bottom },
        { 0, -8, rect(0, -15), 0, -5, Side.top },
    }
    for _, case in ipairs(cases) do
        local x, y, wall, expectedX, expectedY, side = unpack(case)
        local position, collisions = move(world(wall), rect(0, 0), x, y)
        equal(position.x, expectedX, 'x')
        equal(position.y, expectedY, 'y')
        equal(#collisions, 1, 'collisions')
        equal(collisions[1].collisionItem, side, 'side')
        equal(collisions[1].other, wall, 'other')
    end
end)

test('x is resolved before y, so diagonal movement slides along the floor', function()
    local position = move(world(rect(-20, 10, 60, 10)), rect(0, 0), 5, 5)
    equal(position.x, 5, 'x')
    equal(position.y, 0, 'y')
end)

test('cross reports the collision without blocking', function()
    local position, collisions = move(world(rect(15, 0)), rect(0, 0), 8, 0, function()
        return 'cross'
    end)
    equal(position.x, 8, 'x')
    -- Reported by both passes: the rect still overlaps during the y pass.
    equal(#collisions, 2, 'collisions')
    equal(collisions[1].response, 'cross', 'response')
end)

test('removed items no longer collide', function()
    local wall = rect(15, 0)
    local system = world(wall)
    system:remove(wall)
    local position, collisions = move(system, rect(0, 0), 8, 0)
    equal(position.x, 8, 'x')
    equal(#collisions, 0, 'collisions')
end)

harness.done()
