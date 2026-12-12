<!--
  The Engineering tab on /station-of-arcana renders this file beside the Software Factory ring.

  Write in plain Markdown: paragraphs, ## headings, *emphasis*, lists, [links](https://example.com)
  and ![images](/path-in-docs-public.png) all work. This comment is not shown on the page.
-->

Everything runs locally on my hardware. No cloud CI, no external staging environment. I make worktrees for new work, and run `bun run verify` as my CI gate to merge it back into main.

The following is my workflow. 