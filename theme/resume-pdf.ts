import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * The résumé PDF is printed on the author's machine (`bun run resume:pdf`) and committed, so any host can serve
 * it. What it was printed from is fingerprinted beside it; the build warns when the sources have moved on since.
 * Node only: the config and the print script import this, never the page.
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

export function warnIfResumePdfStale() {
  const printed = fs.existsSync(RESUME_PDF_FINGERPRINT) ? fs.readFileSync(RESUME_PDF_FINGERPRINT, 'utf8').trim() : '';
  if (fs.existsSync(RESUME_PDF_OUTPUT) && printed === resumeFingerprint()) return;
  console.warn('\n⚠ resume.pdf is out of date with theme/content/resume.md. Run `bun run resume:pdf` with the site running.\n');
}
