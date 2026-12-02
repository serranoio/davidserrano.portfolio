/**
 * Prints the résumé on /engineering to docs/public/resume.pdf — the file its Download PDF button serves — and
 * records what it was printed from, so the build can warn when the PDF falls behind theme/content/resume.md.
 *
 *   bun run resume:pdf [--url http://localhost:4180]
 *
 * Needs the site running (see site-webview.ts) and Chrome installed: it uses Bun's WebView on its Chrome backend,
 * whose DevTools protocol can print to PDF. The page's print stylesheet (resume-section.css) lays out the sheet,
 * exactly as the browser's own Save as PDF does.
 */
import { RESUME_PDF_OUTPUT, recordResumeFingerprint } from '../theme/resume-pdf';
import { siteOrigin, waitFor, waitForFonts } from './site-webview';

const origin = siteOrigin('RESUME_SITE_URL');

const view = new Bun.WebView({ backend: 'chrome' });
try {
  await view.navigate(`${origin}/engineering`);
  await waitFor(view, `document.querySelector('.resume-sheet h1')`, 'the résumé');
  await waitForFonts(view);
  const { data } = await view.cdp<{ data: string }>('Page.printToPDF', {
    preferCSSPageSize: true,
    printBackground: false,
    displayHeaderFooter: false,
  });
  await Bun.write(RESUME_PDF_OUTPUT, Buffer.from(data, 'base64'));
  recordResumeFingerprint();
  console.log(`Wrote ${RESUME_PDF_OUTPUT}`);
} finally {
  view.close();
}
