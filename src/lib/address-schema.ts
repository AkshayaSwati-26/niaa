import { z } from "zod";
export const AS=z.object({label:z.string().max(20).default("Home"),name:z.string().min(2).max(80),phone:z.string().min(8).max(20),line:z.string().min(5).max(200),city:z.string().min(2).max(60),pincode:z.string().regex(/^\d{6}$/),isDefault:z.boolean().optional()})
