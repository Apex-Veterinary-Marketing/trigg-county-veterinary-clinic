import { getCollection } from "astro:content";

// Live slider order (Webflow item order).
export async function getAllTestimonials() {
  return (await getCollection("testimonials")).sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0));
}
