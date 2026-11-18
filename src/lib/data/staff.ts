import { getCollection, getEntry } from "astro:content";

export async function getAllStaff() {
  return (await getCollection("staff")).sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99)); // live order: Webflow "Order"
}
export async function getStaffBySlug(slug: string) {
  return getEntry("staff", slug);
}
