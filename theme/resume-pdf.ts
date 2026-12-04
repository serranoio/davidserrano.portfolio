import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import type { RsbuildPlugin } from '@rsbuild/core';

/**
 * The résumé PDF is printed on the author's machine and committed, so any host can serve it. While `bun run dev`
 * runs, resumePdfPlugin reprints it after every rebuild that leaves it behind its sources; `bun run resume:pdf`
 * prints it by hand. What it was printed from is fingerprinted beside it; the build warns when the sources have
 * moved on since. Node only: the config and the print script import this, never the page.
 */
const ROOT = process.cwd();

/** Everything that changes what the printed page looks like. */
const RESUME_PDF_SOURCES = ['theme/content/resume.md', 'theme/components/resume-section.css'];

export const RESUME_PDF_OUTPUT = path.join(ROOT, 'docs/public/resume.pdf');
const RESUME_PDF_FINGERPRINT = path.join(ROOT, 'theme/content/resume.pdf.fingerprint');

export function resumeFingerprint(): string {
  const hash = createHash('sha256');
  for (const source of RESUME_PDF_SOURCES) hash.update(fs.readFileSync(path.join(ROOT, source)));
  return hash.digest('hex');
}

/** Records that the PDF now matches its sources. */
export function recordResumeFingerprint() {
  fs.writeFileSync(RESUME_PDF_FINGERPRINT, `${resumeFingerprint()}\n`);
}

function resumePdfStale(): boolean {
  const printed = fs.existsSync(RESUME_PDF_FINGERPRINT) ? fs.readFileSync(RESUME_PDF_FINGERPRINT, 'utf8').trim() : '';
  return !fs.existsSync(RESUME_PDF_OUTPUT) || printed !== resumeFingerprint();
}

export function warnIfResumePdfStale() {
  if (!resumePdfStale()) return;
  console.warn('\n⚠ resume.pdf is out of date with theme/content/resume.md. Run `bun run resume:pdf` with the site running.\n');
}

/**
 * Dev server only: once the site is served, and after each rebuild, reprints resume.pdf from the served page when
 * it lags its sources. One print runs at a time; a rebuild during a print is picked up when that print ends.
 */
export function resumePdfPlugin(): RsbuildPlugin {
  return {
    name: 'resume-pdf',
    setup(api) {
      let port: number | undefined;
      let printing = false;
      const reprintIfStale = () => {
        if (port === undefined || printing || !resumePdfStale()) return;
        printing = true;
        const print = spawn('bun', ['scripts/resume-pdf.ts', '--url', `http://localhost:${port}`], {
          cwd: ROOT,
          stdio: ['ignore', 'inherit', 'inherit'],
        });
        const done = (failed: boolean) => {
          printing = false;
          // A failed print stays stale; it is retried on the next rebuild rather than in a loop.
          if (!failed) reprintIfStale();
        };
        print.on('error', (error) => {
          console.warn(`⚠ resume.pdf was not reprinted: ${error.message}`);
          done(true);
        });
        print.on('exit', (code) => done(code !== 0));
      };
      api.onAfterStartDevServer((params) => {
        port = params.port;
        reprintIfStale();
      });
      api.onDevCompileDone(reprintIfStale);
    },
  };
}
