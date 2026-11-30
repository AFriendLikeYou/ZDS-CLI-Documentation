#!/usr/bin/env node
// @ts-check
/**
 * Früherer Einstieg der Vorschau-App. Die Vorschau gehört jetzt zum normalen Server (server.js,
 * `zds mcp`); diese Datei bleibt, damit bestehende Einträge in claude_desktop_config.json weiter
 * funktionieren.
 *
 * Claude Desktop (claude_desktop_config.json):
 *   "zds": { "command": "node", "args": ["/Users/<du>/zds/src/mcp/app-server.js"] }
 *   oder gleichwertig: "command": "npx", "args": ["zds", "mcp"]
 */
import { pathToFileURL } from 'node:url';
import { handleAsync, start } from './server.js';

/** Wie handleAsync; Name aus der Prototyp-Zeit. */
export const handleWithPreview = handleAsync;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) start();
