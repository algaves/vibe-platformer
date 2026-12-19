-- Just enough of LÖVE to load the game modules. `keys` holds the keys held down.
local keys = {}

package.preload['love.math'] = function()
    return { random = math.random }
end

love = {
    keyboard = {
        isDown = function(...)
            for _, key in ipairs({ ... }) do
                if keys[key] then
                    return true
                end
            end
            return false
        end,
    },
}

return keys
