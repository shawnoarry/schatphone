import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runGit } from './imgbed-migration-lib.mjs'

const repoRoot = resolve(import.meta.dirname, '..')
const assetRoot = 'public/schatphone-assets'
const manifestPath = 'config/bundled-project-assets.json'
const manifest = JSON.parse(await readFile(resolve(repoRoot, manifestPath), 'utf8'))
const pathIsImage = (path) =>
  typeof path === 'string'
  && /^[a-z0-9][a-z0-9._/-]*\.(png|webp|svg)$/i.test(path)
  && path.split('/').every((part) => part && part !== '.' && part !== '..')

if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
  throw new Error('Bundled project asset manifest must be a path map')
}

const expected = new Set()
for (const [original, file] of Object.entries(manifest)) {
  if (!pathIsImage(original) || !pathIsImage(file)) throw new Error(`Invalid asset path: ${original}`)
  if (expected.has(file)) throw new Error(`Duplicate bundled asset: ${file}`)
  expected.add(file)
}
if (!expected.size) throw new Error('Bundled project asset manifest is empty')

async function assertContainedFiles(directory, parent = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = parent + entry.name
    if (entry.isDirectory()) {
      await assertContainedFiles(resolve(directory, entry.name), relative + '/')
    } else if (!entry.isFile() || !expected.has(relative)) {
      throw new Error(`Undeclared or redirected deploy asset: ${relative}`)
    }
  }
}

const tracked = new Set(runGit(repoRoot, ['ls-files', '-z', '--', assetRoot]).split('\0').filter(Boolean))
await assertContainedFiles(resolve(repoRoot, assetRoot))
for (const file of expected) {
  const repoPath = `${assetRoot}/${file}`
  if (!tracked.has(repoPath)) throw new Error(`Deploy asset is not tracked: ${repoPath}`)
  const content = await readFile(resolve(repoRoot, repoPath))
  const isImage = file.endsWith('.webp')
    ? content.toString('ascii', 0, 4) === 'RIFF' && content.toString('ascii', 8, 12) === 'WEBP'
    : file.endsWith('.png')
      ? content.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : /<svg[\s>]/i.test(content.toString('utf8'))
  if (!isImage) throw new Error(`Deploy asset format differs from its filename: ${repoPath}`)
}
console.log(JSON.stringify({ bundledAssetFiles: expected.size }))
