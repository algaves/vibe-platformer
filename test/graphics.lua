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

test('the atlas parser reads every frame of the tileset', function()
    local tiles = spritesheet.parseAtlas(read('assets/spritesheet-tiles-lab.xml'))
    local liquid = tiles:get('liquid')
    assert(liquid and liquid.width == 64 and liquid.height == 64, 'liquid')
    harness.equal(tiles.size, 40, 'tiles')
    local character = spritesheet.parseAtlas(read('assets/spritesheet-character.xml'))
    harness.equal(character:get('stance_0').width, 64, 'character width')
    harness.equal(character.size, 65, 'character frames')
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

test('an animator advances at the same speed at any frame rate', function()
    local lualib = require('lualib_bundle')
    local animator = require('graphics.animator')
    for _, fps in ipairs({ 30, 60, 144 }) do
        local clips = { spin = animator.clip({ 'a', 'b', 'c' }, 0.25) }
        local result = lualib.__TS__New(animator.Animator, clips, 'spin')
        for _ = 1, math.floor(fps * 0.6 + 0.5) do
            result:update(1 / fps)
        end
        harness.equal(result.value, 'c', 'after 0.6 s at ' .. fps)
        for _ = 1, math.floor(fps * 0.3 + 0.5) do
            result:update(1 / fps)
        end
        harness.equal(result.value, 'a', 'loops at ' .. fps)
    end
end)

test('playing another clip restarts it; a clip without loop stays on its end', function()
    local lualib = require('lualib_bundle')
    local animator = require('graphics.animator')
    local clips = {
        walk = animator.clip({ 'w1', 'w2' }, 0.1),
        hit = animator.clip({ 'h1', 'h2' }, 0.1, false),
    }
    local result = lualib.__TS__New(animator.Animator, clips, 'walk')
    result:update(0.1)
    result:play('walk')
    harness.equal(result.value, 'w2', 'same clip goes on')
    result:play('hit')
    harness.equal(result.value, 'h1', 'new clip starts')
    result:update(1)
    harness.equal(result.value, 'h2', 'stays at the end')
end)

harness.done()
