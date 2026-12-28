# Catan Boards

Source of [catan-boards.com](https://catan-boards.com): the fairest Catan boards for 3 and 4 players, a generator for new
ones and a checker for your own board. Next.js, no database, all pages are static.

    npm install
    npm run dev       Website on http://localhost:3000
    npm test          Tests for scoring, search and the published boards
    npm run boards    Work out the fairest boards again (about two minutes)

`npm run boards` rewrites `src/data/fairest-boards.json`. Run it after every change to the scoring, otherwise the tests fail.

    src/lib/catan/scoring.ts    Corner values, fairness score, setup test, search
    src/lib/catan/board.ts      Names, descriptions and board codes for links
    src/components/BoardSvg.tsx  Draws a board, on the server and in the tools
    src/components/BoardTool.tsx Generator and checker
    scripts/find-fairest-boards.ts
    src/lib/i18n.ts             Languages and addresses: English at /, German under /de
    src/views/                  One file per page, with its English and German text
    src/lib/owner.ts            Name and address for the legal notice, required for the live site
