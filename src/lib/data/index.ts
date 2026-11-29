import "server-only";
import { isDemoMode } from "@/lib/env";
import { demoRepo } from "./demo";
import { dbRepo } from "./db";

/** One interface, two backends: Supabase when configured, bundled seed data otherwise. */
export const repo = isDemoMode ? demoRepo : dbRepo;
export type * from "./models";
