// Puts the dictionaries into DATA_DIR: for each one a SQLite file for the API
// and the same file zipped for the app.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { gunzipSync, inflateRawSync } from 'node:zlib'
import { DICTIONARIES, LANGUAGES } from '../src/dictionaries.ts'
import { zipFile } from './zip.ts'

const POLISH_URL = `https://media.githubusercontent.com/media/simon-the-shark/ScrabbleScoreBackend/master/dbs/${DICTIONARIES.pl}.zip`
const POLISH_SHA256 = '940f0714d76ad475df1dff544cf04607a798fb51fe5c8e62df57e19b2d486af1'

const dataDir = process.env.DATA_DIR ?? 'data'
const wordsDir = join(import.meta.dirname, '../words')

/** The Polish dictionary is too big for a word list in the repository. */
async function downloadPolish() {
  const response = await fetch(POLISH_URL)
  if (!response.ok) throw new Error(`Download failed: ${response.status}`)
  const zip = Buffer.from(await response.arrayBuffer())
  const hash = createHash('sha256').update(zip).digest('hex')
  if (hash !== POLISH_SHA256) throw new Error(`Unexpected checksum ${hash}`)

  // The archive (pinned by the checksum) holds a single deflated file, so
  // skipping its local header is all the unzipping needed.
  const start = 30 + zip.readUInt16LE(26) + zip.readUInt16LE(28)
  return { zip, db: inflateRawSync(zip.subarray(start, start + zip.readUInt32LE(18))) }
}

function build(language: string, name: string) {
  const words = gunzipSync(readFileSync(join(wordsDir, `${language}.txt.gz`)))
    .toString()
    .trimEnd()
    .split('\n')

  const path = join(dataDir, `${name}.building`)
  rmSync(path, { force: true })
  const database = new DatabaseSync(path)
  database.exec('CREATE TABLE words (word TEXT PRIMARY KEY) WITHOUT ROWID; BEGIN')
  const insert = database.prepare('INSERT INTO words VALUES (?)')
  for (const word of words) insert.run(word)
  database.exec('COMMIT; VACUUM')
  database.close()

  const db = readFileSync(path)
  rmSync(path)
  return { db, zip: zipFile(`${name}.db`, db) }
}

mkdirSync(dataDir, { recursive: true })
for (const language of LANGUAGES) {
  const name = DICTIONARIES[language]
  const paths = { db: join(dataDir, `${name}.db`), zip: join(dataDir, `${name}.zip`) }
  if (existsSync(paths.db) && existsSync(paths.zip)) {
    console.log(`${name}: already there`)
    continue
  }
  const files = language === 'pl' ? await downloadPolish() : build(language, name)
  for (const type of ['db', 'zip'] as const) {
    writeFileSync(`${paths[type]}.tmp`, files[type])
    renameSync(`${paths[type]}.tmp`, paths[type])
  }
  const megabytes = (file: Buffer) => `${(file.length / 1e6).toFixed(1)} MB`
  console.log(`${name}: ${megabytes(files.zip)} zipped, ${megabytes(files.db)} unpacked`)
}
