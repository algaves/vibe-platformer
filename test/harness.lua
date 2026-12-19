-- Minimal test helpers. Run from the repository root, after `tstl` has filled dist/.
package.path = './dist/?.lua;' .. package.path

local harness = {}
local failures, total = 0, 0

function harness.test(name, fn)
    total = total + 1
    local ok, err = xpcall(fn, debug.traceback)
    if not ok then
        failures = failures + 1
        io.write('FAIL ', name, '\n', err, '\n')
    end
end

function harness.equal(actual, expected, message)
    if actual ~= expected then
        error(string.format('%s: expected %s, got %s', message or 'value', tostring(expected), tostring(actual)), 2)
    end
end

function harness.done()
    io.write(string.format('%d tests, %d failures\n', total, failures))
    os.exit(failures == 0 and 0 or 1)
end

return harness
