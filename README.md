# Field Team Dashboard

A dashboard and reporting system for organisations that run work in many places at once. Managers see every city on one screen, and stakeholders get a clear report on progress, budget and problems.

**Live demo:** https://boda21541.github.io/Portfolio/dashboard-demo/ (all data is fictional)

## Who it is for

| Setup | Example | Live sample |
|---|---|---|
| Construction | A company running projects in several cities tracks progress, contractors, budget and safety visits | [Open](https://boda21541.github.io/Portfolio/dashboard-demo/?demo=construction) |
| CSR | A large company tracks CSR funds, implementing partners and people reached for each project | [Open](https://boda21541.github.io/Portfolio/dashboard-demo/?demo=csr) |
| School programmes | A programme team tracks labs, training and school visits by district | [Open](https://boda21541.github.io/Portfolio/dashboard-demo/?demo=schools) |
| Field teams | Inspections, maintenance, audits or surveys | [Open](https://boda21541.github.io/Portfolio/dashboard-demo/?demo=field) |

Other work fits too: rename "Project", "City", "Contractor" and the status levels in Settings.

![Construction setup](docs/construction.png)

## What it does

| Page | Purpose |
|---|---|
| Dashboard | Coverage, visits today, overdue visits, plans filed, low stock and weekly trend |
| Stakeholder report | Progress, schedule and budget by city and project, with the items that need a decision. Filter by city, print, save as PDF or export |
| Sites or projects | Every place the team covers, with condition, owner and visit history |
| Team | Members, roles and regions |
| Visits | Plan, complete or cancel visits; overdue ones are flagged automatically |
| Daily reports | Morning plan before a cut-off time, evening update with a photo, and a manager view of who has filed |
| Inventory | Stock per site with low-stock flags |
| Rankings | Score per member over the last 30 days |
| Monthly report | Summary by region and member, ready to print, save as PDF or export |
| Resources | Shared checklists and guides |
| Settings | Names, rules, backup and restore |

Lists export to CSV, and the Sites, Team, Visits, Inventory and Resources lists also import it. Light and dark themes and phone screens are supported.

## Run it

There is nothing to install. Download the repository and open `index.html`, or host the folder on any static host.

The public demo is a minified copy in the `dashboard-demo` folder of the Portfolio repository.

## Use your own data

1. Open **Settings**, pick the closest setup, then choose **Start empty**. The names stay and the sample records go.
2. Change any names that do not fit, and turn progress and budget tracking on or off.
3. Add members, then sites. For long lists, use **Export CSV** to see the columns, fill them in, then **Import CSV**.

Defaults, including working days, are in `js/config.js`.

## How figures are calculated

- **Covered:** sites with a completed visit inside the coverage window (30 days by default).
- **Overdue:** planned visits whose date has passed.
- **Behind:** progress is more than 10 points below the share of time used, or the target date has passed.
- **Ahead of work:** the share of budget spent is more than 15 points above progress.
- **Score:** 60% visits done out of visits due, plus 40% evening updates filed out of working days. Cancelled visits do not count. If a member had no visits due, the score uses updates only.

## Limits

Data is stored in one browser. There is no login and no sharing between devices, so this version suits one coordinator or a demo, with stakeholders receiving the PDF or CSV report. For a whole team entering data, or stakeholders signing in to a live view, connect a database and sign-in by replacing `load()` and `save()` in `js/store.js`. Download backups regularly.

## Custom versions

Need this for your organisation, with logins, a shared database or your own fields? Contact me through my [portfolio](https://boda21541.github.io/Portfolio/#contact).

## Built with

HTML, CSS and plain JavaScript, with no dependencies.

## License

All rights reserved. See [LICENSE](LICENSE).
