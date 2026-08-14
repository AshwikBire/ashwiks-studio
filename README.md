# Nemotron Site Designer

A blueprint-styled tool that drafts a landing page concept (copy, structure,
palette) using NVIDIA's Nemotron models via the NIM API.

## Why there's a proxy server

Browsers block direct calls from a webpage to NVIDIA's API (CORS). This
project includes a tiny local Express proxy (`proxy-server.js`). Your browser
talks to the proxy (same machine, no CORS issue), and the proxy talks to
NVIDIA server-to-server (CORS only applies to browser requests, so it never
comes into play there).

## Run it — one click (Windows)

Double-click **`start.bat`** in this folder.

It will:
1. Run `npm install` automatically the first time (if `node_modules` is missing)
2. Open a terminal window running the proxy server (port 3001)
3. Open a terminal window running the app (port 5173)
4. Open your browser to http://localhost:5173 automatically

Leave the two terminal windows open while you use the app. Closing either one
stops that part of the app. To stop everything, just close both windows.

## Run it — manual (any OS)

Two terminals, both in this project folder:

**Terminal 1**
```
npm install
npm run server
```

**Terminal 2**
```
npm run dev
```

Open http://localhost:5173

## Use it

1. Paste your NVIDIA API key (from https://build.nvidia.com, starts with `nvapi-`)
   into the "NVIDIA API key" field.
2. Click **Test connection**.
3. Fill in the brief and click **Generate design**.

## Troubleshooting

- "Could not reach the local proxy server" -> the proxy terminal window isn't running. Re-run `start.bat`, or manually run `npm run server`.
- HTTP 401 from proxy -> bad/expired API key, regenerate at build.nvidia.com.
- HTTP 404 on model -> wrong model ID, use the dropdown default.
