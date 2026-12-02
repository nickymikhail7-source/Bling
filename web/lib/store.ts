import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalize, type Project } from "./project";

/*
 * Project storage. Uses Supabase when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
 * are set (see supabase/schema.sql), otherwise JSON files in web/.data for local use.
 */

const DIR = path.join(process.cwd(), ".data", "projects");
let sb: SupabaseClient | null = null;

export function supa(): SupabaseClient | null {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  if (!sb) sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  return sb;
}

const safeId = (id: string) => /^[a-z0-9]{8,32}$/.test(id);

/** Tells the studio which photo services have keys on this server. */
function withTools(p: Project): Project {
  p.tools = { ai: !!process.env.HIGGSFIELD_API_KEY, stock: !!process.env.PEXELS_API_KEY };
  return p;
}

export async function getProject(id: string): Promise<Project | null> {
  if (!safeId(id)) return null;
  const s = supa();
  if (s) {
    const { data, error } = await s.from("projects").select("data").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data?.data ? withTools(normalize(data.data as Project)) : null;
  }
  try {
    return withTools(normalize(JSON.parse(await fs.readFile(path.join(DIR, `${id}.json`), "utf8")) as Project));
  } catch {
    return null;
  }
}

export async function saveProject(p: Project): Promise<Project> {
  p.updatedAt = new Date().toISOString();
  const s = supa();
  if (s) {
    const { error } = await s.from("projects").upsert({ id: p.id, data: p, updated_at: p.updatedAt });
    if (error) throw new Error(error.message);
    return p;
  }
  await fs.mkdir(DIR, { recursive: true });
  const file = path.join(DIR, `${p.id}.json`);
  await fs.writeFile(file + ".tmp", JSON.stringify(p));
  await fs.rename(file + ".tmp", file);
  return p;
}

export async function listProjects(): Promise<Pick<Project, "id" | "prompt" | "stage" | "updatedAt" | "brand">[]> {
  const s = supa();
  if (s) {
    const { data, error } = await s.from("projects").select("data").order("updated_at", { ascending: false }).limit(30);
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => r.data as Project).map(({ id, prompt, stage, updatedAt, brand }) => ({ id, prompt, stage, updatedAt, brand }));
  }
  try {
    const files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json"));
    const all = await Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(DIR, f), "utf8")) as Project));
    return all
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 30)
      .map(({ id, prompt, stage, updatedAt, brand }) => ({ id, prompt, stage, updatedAt, brand }));
  } catch {
    return [];
  }
}

export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)))
    .map((b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36])
    .join("");
}
