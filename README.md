# ScrabbleScore backend

[Hono](https://hono.dev) on Node, with requests validated by Zod, shared games kept in Postgres (through Drizzle) and dictionaries read from SQLite files (the same ones the app downloads for offline use). Serves the [ScrabbleScoreMobile](https://github.com/simon-the-shark/ScrabbleScoreMobile) app.

Games can be played in Polish (`pl`), English (`en`), German (`de`), Dutch (`nl`), Norwegian (`nb`), Swedish (`sv`) and Catalan (`ca`). `npm run dict` prepares a dictionary for each of them, see [words/README.md](words/README.md) for their sources and licenses. File names are listed in `src/dictionaries.ts` and have to match the app.

## API

| | |
|---|---|
| `GET /api/v1/dictionaries/:language/:word` | `{ "approved": boolean }` |
| `GET /api/v0/sjp/:word` | the same for Polish, used by older apps |
| `GET /download/:dictionary.zip` | zipped SQLite dictionary, e.g. `en-20261224.zip` |
| `POST /api/v1/sessions` | share a game: `{ language?, players: [{ name, points }], moves? }`, in Polish by default |
| `GET /api/v1/sessions/:code` | current state |
| `POST /api/v1/sessions/:code/moves` | `{ id: uuid, player: 1-4, points, word? }`, safe to retry with the same `id` |
| `DELETE /api/v1/sessions/:code/moves/:id` | undo the latest move |
| `POST /api/v1/sessions/:code/finish` | `{ adjustments: number[] }`, points for unused tiles |
| `GET /api/v1/sessions/:code/ws` | WebSocket sending the state on connect and after every change |

There are no accounts: whoever knows the code can edit the game. Games untouched for 30 days are deleted.

## Development

```sh
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:18
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres
npm ci && npm run dict && npm run dev   # http://localhost:8787, Node >= 22.18
npm test
```

The schema lives in `src/db/schema.ts`. After changing it run `npm run db:generate` and commit the new migration.

## Deployment

Build the `Dockerfile` and set `DATABASE_URL`; migrations run on start. Run a single instance, as connected phones are tracked in memory. Optional environment: `PORT` (8787), `DATA_DIR` (dictionaries).
