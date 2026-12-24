import { getCollection } from 'astro:content';

// Full text of every page, for the search box
export async function GET() {
  const pages = await getCollection('pages');
  return new Response(JSON.stringify(Object.fromEntries(pages.map((p) => [p.slug, p.body.replace(/\s+/g, ' ').toLowerCase()]))));
}
