# Catan Boards

Source of [catan-boards.com](https://catan-boards.com): the fairest Catan boards for 3 to 6 players, a generator for
the base game and all expansions, and a checker for your own board. Next.js, no database, all pages are static.

    npm install
    npm run dev       Website on http://localhost:3000
    npm test          Tests for scoring, search and the published boards
    npm run boards    Work out the fairest boards again (about 15 minutes; one list only: npm run boards -- cities 4)

`npm run boards` rewrites `src/data/fairest-boards.json`. Run it after every change to the scoring, otherwise the tests fail.

    src/lib/catan/layouts.ts    Maps, pieces and rules of every game and scenario, from the 2025 rulebooks
    src/lib/catan/scenarios.ts  Names of the scenarios and what is special about them
    src/lib/catan/scoring.ts    Corner values, fairness score, setup test, search
    src/lib/catan/board.ts      Names, descriptions and board codes for links
    src/components/BoardSvg.tsx  Draws a board, on the server and in the tools
    src/components/BoardTool.tsx Generator and checker
    scripts/find-fairest-boards.ts
    src/lib/i18n.ts             Languages and addresses: English at /, German under /de
    src/views/                  One file per page, with its English and German text
    src/lib/owner.ts            Name and address; the legal notice appears once all are filled in
