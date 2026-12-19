/* Change these defaults to fit your organisation. Most can also be edited in Settings. */
const CONFIG = {
  appName: 'Field Team Dashboard',
  site: 'Site', sites: 'Sites',          // e.g. Project, School, Clinic, Store
  member: 'Member', members: 'Team',     // e.g. Site manager, Coordinator, Auditor
  region: 'Region',                      // e.g. City, District, Zone
  partner: '',                           // e.g. Contractor, Implementing partner. Empty hides the field
  metric: '',                            // one extra number per site, e.g. People reached. Empty hides it
  statuses: 'Working|Minor issues|Needs repair|Inactive',   // four levels, best to worst
  track: 'No',                           // Yes turns on dates, progress, budget and the stakeholder report
  currency: '₹',
  planCutoff: '09:30',                   // a morning plan after this time counts as late
  coverageDays: 30,                      // a site is "covered" if visited within this many days
  workDays: [1, 2, 3, 4, 5, 6],          // 0 = Sunday ... 6 = Saturday
  scheduleGap: 10,                       // points behind the expected progress before a project is "Behind"
  budgetGap: 15,                         // points that spending may run ahead of progress
};

/* Ready-made setups: names for things, plus fictional sample data to explore. */
const ISSUES = 'Active|Minor issues|Major issues|On hold';
const TEMPLATES = {
  construction: { label: 'Construction projects', about: 'Sites running in several cities at once',
    settings: { appName: 'Construction Projects Dashboard', site: 'Project', sites: 'Projects', member: 'Site manager', members: 'Site managers', region: 'City', partner: 'Contractor', metric: 'Workers on site', statuses: ISSUES, track: 'Yes' },
    regions: ['Hyderabad', 'Mumbai', 'Bengaluru', 'Chennai', 'Pune'], count: 15, role: 'Site manager',
    names: ['Office Tower', 'Residential Block', 'Flyover', 'Warehouse', 'Hospital Wing', 'Retail Centre', 'School Building', 'Parking Deck', 'Water Plant', 'Hostel Block', 'Bus Terminal', 'Data Centre', 'Community Hall', 'Cold Storage', 'Factory Shed'],
    budget: [20000000, 400000000], metric: [20, 220], purposes: ['Progress inspection', 'Safety audit', 'Quality check', 'Client walk-through'],
    findings: ['Work matches the plan.', 'Two snags to close.', 'Safety checks passed.', 'Material delivery is late.'], items: [['Cement bags', 200], ['Safety helmets', 40], ['Steel rods', 150], ['Shuttering sets', 20]] },
  csr: { label: 'CSR projects', about: 'Funds, partners and impact in one place',
    settings: { appName: 'CSR Projects Dashboard', site: 'Project', sites: 'Projects', member: 'Programme officer', members: 'Programme officers', region: 'City', partner: 'Implementing partner', metric: 'People reached', statuses: ISSUES, track: 'Yes' },
    regions: ['Visakhapatnam', 'Hyderabad', 'Delhi', 'Kolkata', 'Ahmedabad'], count: 18, role: 'Programme officer',
    names: ['Digital Classrooms', 'Clean Water Units', 'Skill Centre', 'Mobile Clinic', 'Tree Planting', 'Solar Lighting', 'Library Upgrade', 'Women Livelihoods', 'School Toilets', 'Science Labs', 'Lake Restoration', 'Nutrition Support', 'Sports Ground', 'Eye Care Camps', 'Waste Recycling', 'Farmer Training', 'Anganwadi Repair', 'Scholarships'],
    budget: [1000000, 40000000], metric: [150, 9000], purposes: ['Field verification', 'Partner review', 'Impact survey', 'Fund use check'],
    findings: ['Records match the site.', 'Receipts pending from partner.', 'People interviewed, feedback good.', 'Second phase to be planned.'], items: [['Survey forms', 100], ['Tablets', 5], ['Display boards', 4]] },
  schools: { label: 'School programme', about: 'Labs, training and school visits',
    settings: { appName: 'School Programme Dashboard', site: 'School', sites: 'Schools', member: 'Coordinator', members: 'Coordinators', region: 'District' },
    regions: ['North', 'South', 'East', 'West', 'Central'], count: 48, role: 'Coordinator',
    names: ['Maple', 'River', 'Hill', 'Lake', 'Garden', 'Bridge', 'Cedar', 'Valley', 'Harbor', 'Meadow', 'Orchard', 'Summit'], kinds: ['High School', 'Primary School', 'Model School', 'Residential School'],
    purposes: ['Lab check', 'Teacher training', 'Student activity', 'Repair follow-up'], findings: ['Lab in regular use.', 'Two kits need replacing.', 'Teachers trained, records updated.', 'Issue logged, follow-up planned.'], items: [['Robotics kits', 5], ['Sensors', 20], ['Batteries', 20], ['Workbooks', 30]] },
  field: { label: 'Field team', about: 'Inspections, maintenance or surveys', settings: {},
    regions: ['North', 'South', 'East', 'West', 'Central'], count: 48, role: 'Field officer',
    names: ['Maple', 'River', 'Hill', 'Lake', 'Garden', 'Bridge', 'Cedar', 'Valley', 'Harbor', 'Meadow', 'Orchard', 'Summit'], kinds: ['Centre', 'Workshop', 'Hub', 'Station'],
    purposes: ['Routine check', 'Training', 'Audit', 'Repair follow-up'], findings: ['All in order.', 'Two items need replacing.', 'Staff trained, records updated.', 'Issue logged, follow-up planned.'], items: [['Toolkit', 1], ['Safety gloves', 10], ['Batteries', 20], ['Printed forms', 25]] },
};
