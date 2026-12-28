# Next Session Prompt

Paste the block below to start the next working session.

```text
You are working on AuthorCraft at D:\Projects\AuthorCraft (GitHub projectamazonph/AuthorCraft), a local-first, AI-assisted ebook authoring desktop app built with Tauri 2, React 19, TypeScript, Vite, and pnpm.

Read AGENTS.md, SESSION-HANDOVER.md, and docs/DECISIONS.md before changing anything. Respect the five layers: domain, ports, usecases, infra, composition, then app and components. Respect the design lock-ins: Phosphor light icons, Space Grotesk and JetBrains Mono, accent #FF6B35, surface #FAF7F2, no glassmorphism, no gradients, no blur, no emoji, no weight 600, tokens only. Edit tokens/authorcraft.tokens.json and run pnpm tokens:build, never edit src/styles/tokens.css by hand. Write TSDoc on public code in the same edit. No em dashes and no banned phrases from tools/eslint-plugin-no-ai-slop/banned-phrases.json.

Current state: v0.1 writing workspace is done and pnpm check passes. Storage is local storage under authorcraft.library.v1 behind the BookRepository port. AI provider adapter and SuggestChapterDraft exist behind ports but are not wired to the UI.

Goal for this session: add delete and reorder actions for books and chapters with tests, then update CHANGELOG.md, SESSION-LOG.md, and SESSION-HANDOVER.md. Run pnpm check before claiming completion and report the real results.
```
