-- Spritesheets and animation, without drawing.
package.path = './test/?.lua;' .. package.path
local harness = require('harness')
local test = harness.test
require('love_stub')

local spritesheet = require('graphics.spritesheet')

local function read(path)
    local file = assert(io.open(path, 'r'))
    local text = file:read('*a')
    file:close()
    return text
end

test('the atlas parser reads every frame of the pack', function()
    local tiles = spritesheet.parseAtlas(read('assets/spritesheet-tiles-default.xml'))
    local water = tiles:get('water')
    assert(water and water.width == 64 and water.height == 64, 'water')
    harness.equal(tiles.size, 314, 'tiles')
    local characters = spritesheet.parseAtlas(read('assets/spritesheet-characters-default.xml'))
    harness.equal(characters:get('character_green_idle').width, 128, 'character width')
end)

test('grid frames skip the spacing', function()
    local frame = spritesheet.gridFrame(19, 18, 64, 64, 1, 0)
    harness.equal(frame.x, 65, 'x')
    harness.equal(frame.y, 65, 'y')
    harness.equal(spritesheet.gridFrame(0, 4, 16, 16, 2, 3).x, 3, 'margin')
end)

test('an unknown frame name fails', function()
    local lualib = require('lualib_bundle')
    local sheet = lualib.__TS__New(spritesheet.SpriteSheet, nil, spritesheet.parseAtlas(''))
    local ok, err = pcall(sheet.frame, sheet, 'nothing')
    assert(not ok, 'no error')
    assert(tostring(err.message or err):find('nothing'), 'message')
end)

test('a flipped cell is mirrored around its centre', function()
    local render = require('tilemap.render')
    local x, y, _, sx, sy, ox = unpack(render.cellTransform({ gid = 1, flipX = true, flipY = false }, 30, 60, 30, 60, 60))
    harness.equal(x, 45, 'x')
    harness.equal(y, 75, 'y')
    harness.equal(sx, -0.5, 'sx')
    harness.equal(sy, 0.5, 'sy')
    harness.equal(ox, 30, 'origin')
end)

harness.done()
