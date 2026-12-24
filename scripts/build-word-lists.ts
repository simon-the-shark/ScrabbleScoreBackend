// Regenerates words/*.txt.gz out of their sources (see words/README.md):
//   npm run words [language...]
// Needed only to update them; new content needs a new name in DICTIONARIES.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import type { ReadableStream as WebStream } from 'node:stream/web'
import { gzipSync } from 'node:zlib'

/** The board is 15 squares wide. */
const MAX_TILES = 15

type Source = {
  words: () => AsyncIterable<string>
  /** A single tile of the language. Other accents than these are ignored in the game. */
  tile: RegExp
}

async function body(url: string) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`)
  return Readable.fromWeb(response.body as WebStream)
}

const lines = (input: Readable) => createInterface({ input, crlfDelay: Infinity })

const github = (path: string) => async function* () {
  yield* lines(await body(`https://raw.githubusercontent.com/${path}`))
}

async function* german() {
  // Nouns are capitalized there and proper names are left out.
  for await (const word of github('enz/german-wordlist/1071d87d9535b57b80ec076c699f2578a28ee9dc/words')()) {
    yield word.toLowerCase().replaceAll('ß', 'ss')
  }
}

async function* catalan() {
  // form|lemma|category|model|morphology
  for await (const line of github('jmontane/disc/e8b6e1c05837345e9bb2eea41d35ec4f040cacd2/sortida.txt')()) {
    yield line.split('|')[0]!
  }
}

async function* norwegian() {
  const dir = mkdtempSync(join(tmpdir(), 'ordbank-'))
  try {
    const archive = join(dir, 'ordbank.tar.gz')
    const url = 'https://www.nb.no/sbfil/leksikalske_databaser/ordbank/20220201_norsk_ordbank_nob_2005.tar.gz'
    await writeFile(archive, await body(url))
    const tar = spawn('tar', ['-xzOf', archive, 'fullformsliste.txt'])
    tar.stdout.setEncoding('latin1')
    // Proper names, abbreviations, symbols and prefixes.
    const skipped = new Set(['prop', 'fork', 'symb', 'pref'])
    for await (const line of lines(tar.stdout)) {
      const [, , word, tags] = line.split('\t')
      if (!tags!.split(' ').some((tag) => skipped.has(tag))) yield word!
    }
  } finally {
    rmSync(dir, { recursive: true })
  }
}

async function* swedish() {
  const url = 'https://svn.spraakbanken.gu.se/sb-arkiv/pub/lmf/saldom/saldom.xml'
  // Leaves out proper names (pm), phrases (*m), abbreviations (*a), affixes
  // (*h, *xc) and forms used only inside compounds.
  const partsOfSpeech = new Set(['nn', 'av', 'vb', 'ab', 'in', 'pp', 'nl', 'pn', 'sn', 'kn', 'al'])
  const compoundForms = new Set(['c', 'ci', 'cm', 'sms'])
  let wanted = false
  let form = ''
  for await (const line of lines(await body(url))) {
    const [, name, value] = /att="(\w+)" val="([^"]*)"/.exec(line) ?? []
    if (name === 'partOfSpeech') wanted = partsOfSpeech.has(value!)
    else if (name === 'writtenForm') form = value!
    else if (name === 'msd' && wanted && !compoundForms.has(value!)) yield form
  }
}

const SOURCES: Record<string, Source> = {
  en: {
    words: github('dolph/dictionary/233d25a56b9ac8bef906916ccf091a976995cce0/enable1.txt'),
    tile: /[a-z]/,
  },
  de: { words: german, tile: /[a-zäöü]/ },
  nl: {
    words: github('OpenTaal/opentaal-wordlist/b250510dda431785f962019167d1415198ff3905/wordlist.txt'),
    tile: /[a-z]/,
  },
  // Not all of these letters have tiles, but blanks can stand for them.
  nb: { words: norwegian, tile: /[a-zæøåäöü]/ },
  sv: { words: swedish, tile: /[a-zåäöüæ]/ },
  ca: { words: catalan, tile: /l·l|ny|qu|[a-jl-pr-vxzç]/ },
}

/** Drops the accents which do not make a different tile. */
const fold = (word: string, tile: RegExp) =>
  [...word.normalize('NFC')]
    .map((char) => (tile.test(char) ? char : char.normalize('NFD').replace(/\p{Mn}/gu, '')))
    .join('')

for (const language of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SOURCES)) {
  const { words, tile } = SOURCES[language]!
  // Rejects also everything capitalized, hyphenated, with spaces etc.
  const playable = new RegExp(`^(?:${tile.source}){2,${MAX_TILES}}$`)
  const result = new Set<string>()
  for await (const word of words()) {
    const folded = fold(word.trim(), tile)
    if (playable.test(folded)) result.add(folded)
  }
  const text = [...result].sort().join('\n') + '\n'
  const path = join(import.meta.dirname, `../words/${language}.txt.gz`)
  writeFileSync(path, gzipSync(text, { level: 9 }))
  console.log(`${language}: ${result.size} words`)
}
