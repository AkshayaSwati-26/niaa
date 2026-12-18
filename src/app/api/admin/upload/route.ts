import { NextResponse } from "next/server";
import { writeFile } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { admin } from "@/lib/auth";

const extensions: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif",
  "video/mp4": "mp4", "video/webm": "webm",
};

export const POST = admin(async (request) => {
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !extensions[file.type]) return NextResponse.json({ error: "Upload a JPG, PNG, WebP, AVIF, MP4 or WebM file." }, { status: 400 });
  const isVideo = file.type.startsWith("video/");
  const maxSize = isVideo ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
  if (file.size > maxSize) return NextResponse.json({ error: isVideo ? "Videos must be 25 MB or smaller." : "Images must be 8 MB or smaller." }, { status: 400 });

  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (cloud && key && secret) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const folder = "niaa";
    const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${secret}`).digest("hex");
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", key);
    form.append("timestamp", timestamp);
    form.append("folder", folder);
    form.append("signature", signature);
    const resourceType = isVideo ? "video" : "image";
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/${resourceType}/upload`, { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: "Media host rejected the upload." }, { status: 502 });
    return NextResponse.json({ url: data.secure_url });
  }

  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "Media hosting is not configured. Set the CLOUDINARY_* variables." }, { status: 503 });
  const name = `${randomUUID()}.${extensions[file.type]}`;
  await writeFile(path.join(process.cwd(), "public", "uploads", name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${name}` });
});
