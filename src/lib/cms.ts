import { db } from "./db";
import { z } from "zod";

export const sectionIds = ["newArrivals", "bestSellers", "featured", "aari"] as const;
export const cmsSchema = z.object({
  heroSub: z.string().max(300),
  sections: z.array(z.object({ id: z.enum(sectionIds), enabled: z.boolean() })).length(4)
    .refine(rows => new Set(rows.map(row => row.id)).size === 4, "Each section must appear once."),
});
export type CmsContent = z.infer<typeof cmsSchema>;
export const defaultContent: CmsContent = {
  heroSub: "Handcrafted Aari blouses, sarees and couture, made for you in Chennai.",
  sections: sectionIds.map(id => ({ id, enabled: true })),
};
export type CmsState = { draft: CmsContent; published: CmsContent; previous?: CmsContent; scheduled?: CmsContent; scheduledAt?: string; updatedAt?: string };
export async function readCms(): Promise<CmsState> {
  const row = await db.setting.findUnique({ where: { key: "cms.home" } });
  if (row) {
    try {
      const data = JSON.parse(row.value) as CmsState;
      if (cmsSchema.safeParse(data.draft).success && cmsSchema.safeParse(data.published).success) {
        if (data.scheduledAt && Date.parse(data.scheduledAt) <= Date.now()) {
          const scheduled = cmsSchema.safeParse(data.scheduled || data.draft);
          if (scheduled.success) return { draft: data.draft, published: scheduled.data, previous: data.published, updatedAt: data.scheduledAt };
        }
        return data;
      }
    } catch { /* Use the default content if a stored document is invalid. */ }
  }
  return { draft: defaultContent, published: defaultContent };
}
export async function publishedContent() {
  const state = await readCms();
  return state.published;
}
