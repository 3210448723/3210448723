# Component sources

The profile uses existing third-party components. The community update script adapts public GitHub data to Metrics' maintained classic EJS templates; the templates render the components.

| File / card | Maintainer | Updates |
| --- | --- | --- |
| `stats.svg` | [anuraghazra/github-readme-stats](https://github.com/anuraghazra/github-readme-stats), MIT | The maintainer-recommended [Stats Action](https://github.com/stats-organization/github-readme-stats-action) refreshes it daily. |
| `languages.svg` | [anuraghazra/github-readme-stats](https://github.com/anuraghazra/github-readme-stats), MIT | The same Stats Action refreshes the language card daily. It aggregates public non-fork repository language bytes, excluding this generated profile repository and the generated blog repository. |
| `metrics-community.svg` | [lowlighter/metrics](https://github.com/lowlighter/metrics), MIT | The workflow fetches the official stable templates and refreshes Notable Contributions and Follow-up from public GitHub REST data. |
| Technology badges | [Shields](https://shields.io/), CC0 | Embedded from the public badge API. |

The overview displays Stars, all-time public commits and contributed-to repositories (with the period shown by the component). PR and issue states are displayed only by the community component so the profile does not mix the different libraries' PR/issue query definitions.

The initial preview snapshots were generated on 2026-11-01 using the maintainers' Stats renderer and Metrics EJS templates. The scheduled community renderer uses the same upstream templates, populated with the currently retrievable public PR and issue search results for this account. It follows GitHub's `author:` search attribution, which can include Copilot PRs created on the account's behalf. External project badges list repositories with public PRs, including open and unmerged PRs; the follow-up bars distinguish PR states. Issue closures marked `not_planned` appear as skipped. Search follows GitHub's next-page links and counts the public results that can actually be retrieved. If the reported total includes results that are no longer readable, a warning records the count difference. Explicitly incomplete or malformed results, invalid pagination, and queries exceeding GitHub's 1,000-result limit still fail the workflow.

The [workflow](https://github.com/3210448723/3210448723/actions/workflows/profile-components.yml) is scheduled for 03:17 UTC (11:17 Asia/Shanghai), can run manually, and runs after changes to the README or workflow are pushed. All three SVG files are regenerated together and committed only after validation. A failed component fails the run instead of silently skipping its update.

Only public information is intended. All authenticated requests use the repository's temporary `GITHUB_TOKEN`, and the community searches explicitly include `is:public`. This workflow does not request a personal token or private repository access. Avatar downloads receive no API token. Public API access is checked by executing the workflow before publishing the profile.

The images embedded by the profile are regenerated component outputs, not hard-coded data. GitHub schedules may be delayed and image caching may delay when a new version becomes visible. The timestamp of the latest successful workflow run is the refresh receipt; each component retains its own public-data query definition.

The community renderer uses an explicit line height, waits for fonts and avatars, and measures the complete content bounds with the upstream system font and common fallback fonts. It includes the top offset and bottom padding when sizing the SVG, then checks that text fits the final viewport. This prevents CI font differences from cropping the bottom status legends on another operating system.
