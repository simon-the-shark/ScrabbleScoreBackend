import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { z } from 'zod'

/**
 * Dictionary file (without the extension) of every language a game can be
 * played in. The app asks for these exact names, so an updated dictionary
 * needs a new one.
 */
export const DICTIONARIES = {
  pl: 'sjp-20200717',
  en: 'en-20261224',
  de: 'de-20261224',
  nl: 'nl-20261224',
  nb: 'nb-20261224',
  sv: 'sv-20261224',
  ca: 'ca-20261224',
} as const

export type Language = keyof typeof DICTIONARIES
export const LANGUAGES = Object.keys(DICTIONARIES) as [Language, ...Language[]]
export const languageSchema = z.enum(LANGUAGES)

function openDictionary(dataDir: string, name: string) {
  const path = join(dataDir, `${name}.db`)
  if (!existsSync(path)) throw new Error(`Missing dictionary ${path}, run "npm run dict" first`)
  const query = new DatabaseSync(path, { readOnly: true }).prepare(
    'SELECT 1 FROM words WHERE word = ?',
  )
  return { has: (word: string) => query.get(word.toLowerCase()) !== undefined }
}

export function openDictionaries(dataDir: string) {
  return Object.fromEntries(
    LANGUAGES.map((language) => [language, openDictionary(dataDir, DICTIONARIES[language])]),
  ) as Record<Language, ReturnType<typeof openDictionary>>
}
