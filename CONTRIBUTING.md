# Contributing to crumbr

Thanks for helping! crumbr finds and classifies the cookies a site sets. Every cookie added to the database makes scans more useful for everyone.

Have a question or an idea? Start a [discussion](https://github.com/ckgiri/crumbr/discussions).

## Ways to contribute

| You can… | How |
|---|---|
| Add a cookie or an ad-tech domain | Edit [src/db.ts](src/db.ts) and open a PR with a link to the vendor's own documentation |
| Report a cookie that's classified wrongly | [Open a bug report](https://github.com/ckgiri/crumbr/issues/new?template=bug-report.yml) with the name, domain and a source |
| Add an export format for another consent banner | [Open a feature request](https://github.com/ckgiri/crumbr/issues/new?template=feature-request.yml) first |
| Improve the docs | Typos, clearer wording, better examples. Small PRs are welcome without an issue |

New here? Look for issues labelled [good first issue](https://github.com/ckgiri/crumbr/labels/good%20first%20issue).

## Adding a cookie

Each entry in `DATABASE` has:

```ts
E("_ga", "Google Analytics", "analytics", "Tells visitors apart", "2 years"),
//  pattern  vendor           category     purpose                duration (optional)
```

- **pattern**: an exact name, a prefix ending in `*` (`_ga_*`), or a `/regular expression/`.
- **domain** (6th argument): required when the name is generic (like `fr` or `IDE`), so it only matches on the vendor's own domain.
- **category**: `necessary`, `functional`, `analytics` or `marketing`, following the vendor's documentation.
- **duration**: the vendor's documented typical lifetime. Leave it out when unsure.

Ad-tech and analytics companies whose cookie names vary go in `DOMAINS` instead: every cookie on their domain belongs to them.

Every PR that adds cookies needs a link to the vendor's cookie documentation or privacy policy. Please don't add guesses.

## Set up

You need Node.js 18 or later.

```bash
git clone https://github.com/ckgiri/crumbr.git
cd crumbr
npm install
npm test           # all tests
npm run typecheck  # TypeScript
npm run build      # builds dist/
node dist/cli.js scan https://example.com --channel chrome
```

## Project layout

| Path | What's in it |
|---|---|
| [src/db.ts](src/db.ts) | The cookie and domain database |
| [src/classify.ts](src/classify.ts) | Matching names and domains |
| [src/audit.ts](src/audit.ts) | The checks and the summary |
| [src/report.ts](src/report.ts) | Markdown and consentbar output |
| [src/parse.ts](src/parse.ts) | `Set-Cookie` and `Cookie` header parsing |
| [src/cli.ts](src/cli.ts) | The `crumbr` command and the Playwright scan |
| [test/crumbr.test.ts](test/crumbr.test.ts) | Tests |

## Rules that keep crumbr reliable

1. **Sources, not guesses.** Every database entry comes from the vendor's own documentation.
2. **No false alarms.** Generic names match only on their vendor's domain; "looks necessary" hints never raise or clear an issue.
3. **Zero dependencies in the core.** Playwright stays an optional peer dependency for the scan command only.
4. **Not legal advice.** Messages describe what was found and what usually fixes it; they never promise compliance.

## Tests

For every change, add the new case and a near miss that must not match. Run `npm test` and `npm run typecheck` before opening a PR.

## Pull requests

- Keep each PR focused on one thing; several small PRs beat one large one.
- All checks must pass: CI runs the type check, tests and build on Node 18, 20, 22 and 24.
- Don't bump the version or edit the changelog; that happens at release time.

## Code of conduct

Be kind and assume good intent. Everyone taking part agrees to the [Code of Conduct](CODE_OF_CONDUCT.md).
