const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const config = require('../config/config')
const update = require('../cmd/update')

test('update creates docs directory when missing and skips it with nolocal', async t => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sfdx-update-'))
  const binDir = path.join(tmpDir, 'bin')
  const projectDir = path.join(tmpDir, 'project')
  const nolocalDir = path.join(tmpDir, 'nolocal')
  fs.mkdirSync(binDir)
  fs.mkdirSync(projectDir)
  fs.mkdirSync(nolocalDir)

  const stubSfdx = path.join(binDir, 'sfdx')
  fs.writeFileSync(
    stubSfdx,
    '#!/bin/sh\nif [ "$2" = "--json" ]; then printf \'{"commands":[]}\'; else printf ok; fi\n',
    {
      mode: 0o755
    }
  )

  const origPath = process.env.PATH
  const origProjectPath = config.projectPath
  process.env.PATH = `${binDir}${path.delimiter}${origPath}`
  t.after(() => {
    process.env.PATH = origPath
    config.projectPath = origProjectPath
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  config.projectPath = nolocalDir
  update.handler({ silent: true, nolocal: true })
  assert.equal(fs.existsSync(path.join(nolocalDir, 'docs')), false)

  config.projectPath = projectDir
  const firstResult = update.handler({ silent: true })
  await new Promise(resolve => setImmediate(resolve))

  assert.equal(firstResult.stderr, undefined)
  assert.equal(fs.existsSync(path.join(projectDir, 'docs', 'sfdx-ref.txt')), true)
  assert.equal(fs.existsSync(path.join(projectDir, 'docs', 'sfdx-help.txt')), true)
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(projectDir, 'docs', 'sfdx-help-extended.json'), 'utf8')), {
    commands: []
  })

  const secondResult = update.handler({ silent: true })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(secondResult.stderr, undefined)
})
