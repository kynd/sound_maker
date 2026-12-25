import { defineCollection, z } from 'astro:content';

const pages = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    group: z.enum(['basics', 'manipulation', 'scenes', 'contemporary', 'toys', 'layers', 'lights']),
    order: z.number(),
    // Smaller heading inside a group, e.g. "Onkyokei"
    sub: z.string().optional(),
    // One sentence, used as the lead paragraph and in the index
    lead: z.string(),
    // Signal path, "Noise > Filter > Out"
    flow: z.string(),
    // Boxes on the return path when the signal loops back
    feedback: z.string().optional(),
    // Slugs of the pages a toy borrows from
    uses: z.array(z.string()).default([]),
  }),
});

export const collections = { pages };
