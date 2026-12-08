/**
 * Lints the frontmatter of every post in docs/blog/ and fails when a rule is broken.
 *
 *   bun run lint:posts
 *
 * Rules:
 *   - a published post carries a `date`
 *   - any `date`, published or draft, is written MM/DD/YYYY and is a real calendar date
 *
 * `bun run build` runs this first, so a post that breaks a rule never ships.
 */
import { BLOG_FILES, readBlogFile } from '../theme/blog-posts';
import { FRONTMATTER_DATE_FORMAT, isStandardFrontmatterDate } from '../theme/dates';
import { frontmatterOf, isPublished, parseScalar } from '../theme/frontmatter';

function dateProblem(source: string): string | undefined {
  const date = parseScalar(frontmatterOf(source), 'date');
  if (!date) return isPublished(source) ? `published without a date (add \`date: ${FRONTMATTER_DATE_FORMAT}\`)` : undefined;
  return isStandardFrontmatterDate(date) ? undefined : `date "${date}" is not a real date written ${FRONTMATTER_DATE_FORMAT}`;
}

const problems = BLOG_FILES.flatMap((file) => {
  const problem = dateProblem(readBlogFile(file));
  return problem ? [`docs/blog/${file}: ${problem}`] : [];
});

if (problems.length > 0) {
  console.error(`lint:posts found ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join('\n')}`);
  process.exit(1);
}
console.log(`lint:posts: ${BLOG_FILES.length} posts OK`);
