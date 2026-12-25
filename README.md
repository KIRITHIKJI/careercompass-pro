# CareerCompass Pro

A free web app that takes a college student in India from "I don't know what employers want" to "I can show proof I'm ready". It is being built in steps: see [the roadmap](docs/ROADMAP.md).

## Run it

You need Node.js 24. Use two terminals.

```
cd server
npm install
npm run dev
```

```
cd client
npm install
npm run dev
```

Open http://localhost:5173.

With no settings, the server uses a temporary database that is wiped when it stops. To keep data, copy `.env.example` to `server/.env` and add a MongoDB Atlas connection string.

## Check it

In `server`: `npm run typecheck` and `npm test`. In `client`: `npm run build`, which also checks types.
