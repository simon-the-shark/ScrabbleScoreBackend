# ScrabbleScore backend

[Hono](https://hono.dev) on Node, with requests validated by Zod, shared games kept in Postgres (through Drizzle) and the dictionary read from a SQLite file (the same one the app downloads for offline use). Serves the [ScrabbleScoreMobile](https://github.com/simon-the-shark/ScrabbleScoreMobile) app.

The dictionary is a snapshot of https://sjp.pl/sl/growy/ from July 2020, kept in `dbs/` with Git LFS. `npm run dict` downloads it from this repository's `master` branch, so Git LFS is not needed locally.

## API

| | |
|---|---|
| `GET /api/v0/sjp/:word` | `{ "approved": boolean }` |
| `GET /download/sjp-20200717.zip` | zipped SQLite dictionary |
| `POST /api/v1/sessions` | share a game: `{ players: [{ name, points }], moves? }` |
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

Build the `Dockerfile` and set `DATABASE_URL`; migrations run on start. Run a single instance, as connected phones are tracked in memory. Optional environment: `PORT` (8787), `DATA_DIR` (dictionary).
