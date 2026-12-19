# Field Team Dashboard

A dashboard and reporting system for any team that works in the field: inspections, training, maintenance, audits, health visits or surveys. Rename "Site", "Member" and "Region" in Settings and it fits your work.

**Live demo:** https://boda21541.github.io/field-team-dashboard/ (fictional sample data)

![Dashboard](docs/dashboard.png)

## What it does

| Page | Purpose |
|---|---|
| Dashboard | Coverage, visits today, overdue visits, plans filed, low stock and weekly trend |
| Sites | Every place the team covers, with condition, owner and visit history |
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

For GitHub Pages: **Settings > Pages > Deploy from a branch > main > / (root)**.

## Use your own data

1. Open **Settings** and choose **Start empty**.
2. Rename the labels, for example Site to Clinic.
3. Add members, then sites. For long lists, use **Export CSV** to see the columns, fill them in, then **Import CSV**.

Defaults, including working days, are in `js/config.js`.

## How figures are calculated

- **Covered:** sites with a completed visit inside the coverage window (30 days by default).
- **Overdue:** planned visits whose date has passed.
- **Score:** 60% visits done out of visits due, plus 40% evening updates filed out of working days. Cancelled visits do not count. If a member had no visits due, the score uses updates only.

## Limits

Data is stored in one browser. There is no login and no sharing between devices, so this version suits one coordinator or a demo. For a whole team entering data from their own phones, connect a database and sign-in by replacing `load()` and `save()` in `js/store.js`. Download backups regularly.

## Built with

HTML, CSS and plain JavaScript, with no dependencies.

## License

MIT. See [LICENSE](LICENSE).
