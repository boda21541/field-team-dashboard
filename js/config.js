/* Change these defaults to fit your team. Most can also be edited in Settings. */
const CONFIG = {
  appName: 'Field Team Dashboard',
  site: 'Site', sites: 'Sites',          // e.g. School, Clinic, Store, Farm, Project
  member: 'Member', members: 'Team',     // e.g. Coordinator, Technician, Auditor
  region: 'Region',                      // e.g. District, Zone, City
  planCutoff: '09:30',                   // a morning plan after this time counts as late
  coverageDays: 30,                      // a site is "covered" if visited within this many days
  workDays: [1, 2, 3, 4, 5, 6],          // 0 = Sunday ... 6 = Saturday
};
const SITE_STATUS = ['Working', 'Minor issues', 'Needs repair', 'Inactive'];
