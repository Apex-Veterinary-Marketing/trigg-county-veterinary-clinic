// Site search index for /search (replaces Webflow's site search): every page
// the live site indexes — the static pages (title = meta title), every service,
// doctor, staff member and published blog post — with its plain text, so
// /search can show Webflow-style results (title, URL, highlighted excerpt).
// Built statically; /search filters it in the browser.
import type { APIRoute } from "astro";
import { getAllServices } from "../lib/data/services";
import { getAllDoctors } from "../lib/data/doctors";
import { getAllStaff } from "../lib/data/staff";
import { getAllPosts, postHref } from "../lib/data/blog";
import { getSiteInfo } from "../lib/data/site";
import { stripHtml } from "../lib/utils/stripHtml";

const pages = [
  { url: "/", title: "High-Quality Vet Hospital in Cadiz, KY | Trigg County Veterinary Clinic", text: "Did You Search For \"Vet Near Me\"? We've Got You Covered. Trigg County Veterinary Clinic Has Quality Vet Care In Cadiz." },
  { url: "/services", title: "Our Services I Trigg County Veterinary Clinic", text: "Veterinary Services" },
  { url: "/meet-the-team", title: "Meet Our Doctor | Shaina Hart, DVM | Trigg County Veterinary Clinic", text: "Our team. Meet our doctors and staff." },
  { url: "/photo-gallery", title: "Clinic Photos Of Our Veterinary Clinic In Cadiz, KY | Trigg County Veterinary Clinic", text: "Clinic Photos" },
  { url: "/blog", title: "News | The Latest in Vet Care in Cadiz, KY | Trigg County Veterinary Clinic", text: "Blog" },
  { url: "/online-pharmacy", title: "Online Pharmacy | Trigg County Veterinary Clinic", text: "TCVC is now offering you the chance to purchase certain products straight from our distributor." },
  { url: "/comunity-pet-program", title: "Low-Income Spay & Neuter Program", text: "Community Pet Program Low Income FELINE Spay/Neuter Pre-Checklist (Spay/Neuter, Rabies 1 year Vaccine, Pain injection)" },
  { url: "/general-information-request", title: "Have General Questions For Our Staff? | Trigg County Veterinary Clinic", text: "General Information Request. This form is intended for non-urgent requests only, such as general questions, prescription refill inquiries, or other administrative matters." },
];

export const GET: APIRoute = async () => {
  const site = await getSiteInfo();
  const services = (await getAllServices()).map((s) => ({
    url: `/services/${s.id}`,
    title: s.data.metaTitle || s.data.name,
    text: stripHtml(s.data.contentBlocks.map((b) => b.body).join(" ")),
  }));
  const doctors = (await getAllDoctors()).map((d) => ({ url: `/doctors/${d.id}`, title: d.data.name, text: stripHtml(d.data.bio || "") }));
  const staff = (await getAllStaff()).map((s) => ({ url: `/staff/${s.id}`, title: site.practiceName, text: `${s.data.name}. ${stripHtml(s.data.bio || "")}` }));
  const posts = (await getAllPosts()).map((p) => ({
    url: postHref(p),
    title: p.data.titleTag || p.data.name,
    text: stripHtml(`${p.data.name}. ${p.body || ""}`),
  }));
  return new Response(JSON.stringify([...pages, ...services, ...doctors, ...staff, ...posts]), { headers: { "Content-Type": "application/json" } });
};
