import { getCollection } from "astro:content";

export async function getAllSocialLinks() {
  return (await getCollection("socialLinks")).sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99));
}
