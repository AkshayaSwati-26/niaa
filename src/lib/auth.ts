import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { can, permissionFor, type Permission } from "@/lib/permissions";

const SESSION_MS = 12 * 60 * 60 * 1000;
const secret = () => {
  if (!process.env.AUTH_SECRET) throw new Error("AUTH_SECRET missing");
  return process.env.AUTH_SECRET;
};

export const hash = (password: string) => {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
};

export const verifyPw = (password: string, stored: string) => {
  try {
    const [salt, key] = stored.split(":");
    if (!salt || !key) return false;
    const expected = Buffer.from(key, "hex");
    const actual = scryptSync(password, salt, 64);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch { return false; }
};

const mac = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");
const tokenId = (cookieName: string): string | null => {
  try {
    const token = cookies().get(cookieName)?.value;
    if (!token) return null;
    const parts = token.split(".");
    const [id, expiry] = parts;
    const signature = parts[parts.length - 1];
    const signedValue = parts.length === 4 ? `${parts[0]}.${parts[1]}.${parts[2]}` : `${id}.${expiry}`;
    if (!id || !expiry || !signature || !/^\d+$/.test(expiry) || Date.now() > Number(expiry)) return null;
    const expected = Buffer.from(mac(signedValue));
    const actual = Buffer.from(signature);
    return expected.length === actual.length && timingSafeEqual(expected, actual) ? id : null;
  } catch { return null; }
};

export const makeSession = (id: string) => {
  const value = `${id}.${Date.now() + SESSION_MS}`;
  return `${value}.${mac(value)}`;
};
export const makeAdminSession = (id: string, tokenVersion: number) => {
  const value = `${id}.${Date.now() + SESSION_MS}.${tokenVersion}`;
  return `${value}.${mac(value)}`;
};
export const adminId = () => tokenId("niaa_admin");
export const userId = () => tokenId("niaa_user");
export const makeUserSession = makeSession;
export const cookieOpts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_MS / 1000 };
export const userCookie = { ...cookieOpts, maxAge: 30 * 86400 };

export async function currentStaff() {
  const id = adminId();
  if (!id) return null;
  const staff = await db.staff.findUnique({ where: { id } });
  const token = cookies().get("niaa_admin")?.value.split(".");
  if (token?.length === 4 && staff && Number(token[2]) !== staff.tokenVersion) return null;
  return staff;
}

export function sameOrigin(request: Request) {
  try {
    const host = request.headers.get("x-forwarded-host")?.split(",")[0].trim() || request.headers.get("host");
    const source = request.headers.get("origin") || request.headers.get("referer");
    if (!host || !source) return false;
    return new URL(source).host.toLowerCase() === host.toLowerCase();
  } catch { return false; }
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const privateJson = (body: unknown, status: number) => {
  const response = NextResponse.json(body, { status });
  response.headers.set("Cache-Control", "no-store, private");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
};

export function requirePermission(permission: Permission) {
  return async (request: Request) => {
    const staff = await currentStaff();
    if (!staff?.active) return { staff: null, response: privateJson({ error: "Unauthorized" }, 401) };
    if (!can(staff, permission)) return { staff: null, response: privateJson({ error: "Forbidden" }, 403) };
    if (!SAFE_METHODS.has(request.method.toUpperCase()) && !sameOrigin(request)) {
      return { staff: null, response: privateJson({ error: "Request origin could not be verified." }, 403) };
    }
    return { staff, response: null };
  };
}

function routeEntity(pathname: string) {
  const parts = pathname.replace(/^\/api\/admin\/?/, "").split("/").filter(Boolean);
  return { entity: parts[0] || "admin", entityId: parts.length > 1 && !["invoice", "ship", "refund"].includes(parts[1]) ? parts[1] : null };
}

export const admin = (
  handler: (request: any, context: any) => Promise<Response>,
  requestedPermission?: Permission,
) => async (request: NextRequest, context: any): Promise<Response> => {
  const permission = requestedPermission || permissionFor(request.nextUrl.pathname, request.method);
  const check = await requirePermission(permission)(request);
  if (check.response) return check.response;

  // CONTENT staff may maintain product descriptions and imagery, but the legacy editor also
  // accepts prices and stock. Reject those fields here until the narrower product editor ships.
  if (check.staff?.role === "CONTENT" && request.nextUrl.pathname.includes("/products") && !SAFE_METHODS.has(request.method)) {
    try {
      const body = await request.clone().json();
      if (body && ["price", "comparePrice", "stock", "variants"].some((key) => key in body)) {
        return privateJson({ error: "Content staff cannot change prices or inventory." }, 403);
      }
    } catch { /* the endpoint's own validator returns the malformed-body response */ }
  }

  const response = await handler(request, context);
  if (check.staff?.role === "CONTENT" && request.nextUrl.pathname.includes("/products") && request.method === "GET" && response.ok) {
    try {
      const result = await response.clone().json();
      const redact = (product: any) => {
        if (!product || typeof product !== "object") return product;
        const { price: _price, comparePrice: _comparePrice, ...safe } = product;
        if (Array.isArray(safe.variants)) safe.variants = safe.variants.map(({ stock: _stock, ...variant }: any) => variant);
        return safe;
      };
      const safeResult = Array.isArray(result) ? result.map(redact) : result?.rows ? { ...result, rows: result.rows.map(redact) } : redact(result);
      const safeResponse = privateJson(safeResult, response.status);
      response.headers.forEach((value, key) => { if (!new Set(["content-type", "content-length", "cache-control", "x-robots-tag"]).has(key.toLowerCase())) safeResponse.headers.set(key, value); });
      return safeResponse;
    } catch { /* the endpoint response is not JSON; leave its normal error response */ }
  }
  response.headers.set("Cache-Control", "no-store, private");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (!SAFE_METHODS.has(request.method.toUpperCase()) && response.ok && check.staff && !request.nextUrl.pathname.startsWith("/api/admin/staff")) {
    try {
      const { entity, entityId } = routeEntity(request.nextUrl.pathname);
      let changedFields: string[] = [];
      try {
        const body = await request.clone().json();
        if (body && typeof body === "object") changedFields = Object.keys(body).filter((key) => !/password|secret|token|key/i.test(key));
      } catch { /* file uploads and empty actions have no JSON field list */ }
      await db.auditLog.create({ data: {
        staffId: check.staff.id,
        action: `${request.method.toUpperCase()} ${request.nextUrl.pathname}`,
        entity,
        entityId,
        after: { changedFields, status: response.status },
        ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() || null,
      } });
    } catch (error) {
      console.error("Unable to write admin audit event", error);
    }
  }
  return response;
};
