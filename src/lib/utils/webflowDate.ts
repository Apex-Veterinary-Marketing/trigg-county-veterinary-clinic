// Webflow's date format on this site ("November 4, 2026"). Post dates are
// stored as the calendar day in the site's time zone (see import-cms.mjs), at
// UTC midnight, so they are formatted in UTC.
export const webflowDate = (d?: Date) =>
  d ? d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
