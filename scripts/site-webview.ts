/**
 * Shared by the scripts that capture a page of the running site with Bun's built-in WebView.
 * The site must already be served — `bun run dev` (default http://localhost:4180) or `bun run build && bun run preview`.
 */
import { parseArgs } from 'node:util';

const TIMEOUT_MS = 30_000;
const DEFAULT_ORIGIN = 'http://localhost:4180';

/** The site to capture: `--url <origin>`, else the given environment variable, else the dev server. */
export function siteOrigin(envVar: string): string {
  const { values } = parseArgs({ options: { url: { type: 'string' } } });
  return (values.url ?? process.env[envVar] ?? DEFAULT_ORIGIN).replace(/\/$/, '');
}

/** Resolves once a page-side expression is truthy. */
export async function waitFor(view: Bun.WebView, expression: string, what: string) {
  const deadline = Date.now() + TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await view.evaluate<boolean>(`Promise.resolve(${expression}).then(Boolean)`)) return;
    await Bun.sleep(100);
  }
  throw new Error(`Timed out after ${TIMEOUT_MS} ms waiting for ${what} at ${view.url}`);
}

export const waitForFonts = (view: Bun.WebView) =>
  waitFor(view, `document.fonts.ready.then(() => document.fonts.status === 'loaded')`, 'fonts');
