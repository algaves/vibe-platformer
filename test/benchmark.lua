-- Time per `move` for a moving rect in a field of static tiles.
package.path = './dist/?.lua;' .. package.path

local lualib = require('lualib_bundle')
local collision = require('collision')

local new = lualib.__TS__New
local Rect, Vector2 = collision.Rect, collision.Vector2

local function rect(x, y, w, h)
    return new(Rect, new(Vector2, x, y), new(Vector2, w, h))
end

local ITERATIONS = 500

local systems = {
    { 'linear', function()
        return new(collision.LinearCollision)
    end },
    { 'grid', function()
        return new(require('broadphase.grid').GridCollision, 64)
    end },
    { 'quadtree', function(side)
        return new(require('broadphase.quadtree').QuadTreeCollision, rect(0, 0, side * 30, side * 30))
    end },
}

for _, side in ipairs({ 16, 32, 64, 128 }) do
    for _, entry in ipairs(systems) do
        local name, create = entry[1], entry[2]
        local system = create(side)
        for row = 0, side - 1 do
            for column = 0, side - 1 do
                -- Every fourth tile is solid.
                if (row + column) % 4 == 0 then
                    system:add(rect(column * 30, row * 30, 30, 30))
                end
            end
        end

        local item = rect(side * 15, side * 15, 24, 48)
        local step = new(Vector2, 5, 5)
        local start = os.clock()
        for _ = 1, ITERATIONS do
            system:move(step, item)
        end
        local elapsed = os.clock() - start

        io.write(string.format('%-8s %5d items: %8.1f us/move\n', name, #system.items, elapsed / ITERATIONS * 1e6))
    end
end
