import type { CollectionEntry } from "astro:content";
import { getServicesByCategory } from "./services";

// The live navbar / footer service lists: one Webflow collection list per
// Services Category, sorted by the item's Name (A→Z), showing its Custom Name.
type Service = CollectionEntry<"services">;
const byName = (a: Service, b: Service) => a.data.name.localeCompare(b.data.name, "en");

export async function getNavServices() {
  const [dental, surgery, general] = await Promise.all(
    ["dental-care", "surgery", "general"].map(async (c) => (await getServicesByCategory(c)).sort(byName))
  );
  return { dental, surgery, general };
}
export const serviceHref = (s: Service) => `/services/${s.id}`;
export const serviceLabel = (s: Service) => s.data.customName || s.data.name;
