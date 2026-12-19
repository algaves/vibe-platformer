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

local systems = {
    linear = function()
        return new(collision.LinearCollision)
    end,
    grid = function()
        return new(require('broadphase.grid').GridCollision, 32)
    end,
    quadtree = function()
        -- Smaller than the random scenes, to cover items outside the bounds.
        return new(require('broadphase.quadtree').QuadTreeCollision, rect(0, 0, 512, 512))
    end,
}
local create

local function world(...)
    local system = create()
    for _, item in ipairs({ ... }) do
        system:add(item)
    end
    return system
end

local function move(system, item, x, y, filter)
    local result = system:move(new(Vector2, x, y), item, filter)
    return result[1], result[2]
end

for name, factory in pairs(systems) do
    create = factory
    test(name .. ': free movement reaches the goal and leaves the item untouched', function()
        local item = rect(0, 0)
        local position, collisions = move(world(rect(100, 100)), item, 5, 3)
        equal(position.x, 5, 'x')
        equal(position.y, 3, 'y')
        equal(#collisions, 0, 'collisions')
        equal(item.x, 0, 'item x')
    end)

    test(name .. ': slide stops at each side and reports it', function()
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

    test(name .. ': x is resolved before y, so diagonal movement slides along the floor', function()
        local position = move(world(rect(-20, 10, 60, 10)), rect(0, 0), 5, 5)
        equal(position.x, 5, 'x')
        equal(position.y, 0, 'y')
    end)

    test(name .. ': cross reports the collision without blocking', function()
        local position, collisions = move(world(rect(15, 0)), rect(0, 0), 8, 0, function()
            return 'cross'
        end)
        equal(position.x, 8, 'x')
        -- Reported by both passes: the rect still overlaps during the y pass.
        equal(#collisions, 2, 'collisions')
        equal(collisions[1].response, 'cross', 'response')
    end)

    test(name .. ': removed items no longer collide', function()
        local wall = rect(15, 0)
        local system = world(wall)
        system:remove(wall)
        local position, collisions = move(system, rect(0, 0), 8, 0)
        equal(position.x, 8, 'x')
        equal(#collisions, 0, 'collisions')
    end)
end

-- A broadphase must match the linear system, including the order of collisions.
local function compare(name, factory)
    test(name .. ': matches linear on random scenes', function()
        math.randomseed(7)
        local linear, other = systems.linear(), factory()
        local items = {}
        for i = 1, 150 do
            items[i] = rect(math.random(-50, 600), math.random(-50, 600), math.random(5, 80), math.random(5, 80))
            linear:add(items[i])
            other:add(items[i])
        end

        local function filter(_, item)
            return item.width > 60 and 'cross' or 'slide'
        end
        local function blocked(mover)
            for _, item in ipairs(linear.items) do
                if item.width <= 60 and collision.isOverloadRect(mover, item) then
                    return true
                end
            end
            return false
        end

        local compared = 0
        for round = 1, 3000 do
            -- Move, remove and re-add items along the way.
            local changed = items[math.random(#items)]
            if round % 3 == 0 then
                changed.x, changed.y = math.random(-50, 600), math.random(-50, 600)
                linear:update(changed)
                other:update(changed)
            elseif round % 7 == 0 then
                linear:remove(changed)
                other:remove(changed)
            elseif round % 11 == 0 then
                linear:add(changed)
                other:add(changed)
            end

            local mover = rect(math.random(-50, 600), math.random(-50, 600), 12, 20)
            if not blocked(mover) then
                local x, y = math.random(-60, 60), math.random(-60, 60)
                local expected, hits = move(linear, mover, x, y, filter)
                local actual, otherHits = move(other, mover, x, y, filter)
                equal(actual.x, expected.x, 'x in round ' .. round)
                equal(actual.y, expected.y, 'y in round ' .. round)
                equal(#otherHits, #hits, 'collisions in round ' .. round)
                for i = 1, #hits do
                    equal(otherHits[i].other, hits[i].other, 'order in round ' .. round)
                end
                compared = compared + 1
            end
        end
        assert(compared > 500, 'too few comparisons: ' .. compared)
    end)
end

compare('grid', systems.grid)
compare('quadtree', systems.quadtree)

test('bounce reflects the overshoot, touch stops at contact', function()
    local system = new(collision.LinearCollision)
    system:add(rect(0, 20))
    for response, expected in pairs({ bounce = 5, touch = 10 }) do
        local position = system:move(new(Vector2, 0, 15), rect(0, 0), function()
            return response
        end)[1]
        equal(position.y, expected, response)
    end
end)

harness.done()
