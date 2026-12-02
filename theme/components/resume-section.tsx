// The author writes the résumé here, in Markdown; the MDX pipeline compiles it to a component.
import Resume from '../content/resume.md';
import { RESUME_PDF } from '../resume';
import './resume-section.css';

/** The résumé as a sheet of paper, with its printed copy one click away. */
export function ResumeSection() {
  return (
    <section id="resume" className="resume" aria-labelledby="resume-heading">
      <header className="resume__bar">
        <h2 id="resume-heading" className="resume__heading">Résumé</h2>
        <a className="resume__download" href={RESUME_PDF.href} download={RESUME_PDF.fileName}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />
          </svg>
          Download PDF
        </a>
      </header>
      <article className="resume-sheet"><Resume /></article>
    </section>
  );
}
