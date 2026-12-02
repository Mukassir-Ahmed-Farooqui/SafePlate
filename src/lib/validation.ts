import { z } from "zod";

/** Shared zod schemas. Every API input is parsed with one of these; unknown keys are rejected. */
export const uuid = z.string().uuid();
const text = (min: number, max: number) => z.string().trim().min(min).max(max);

export const reportCategory = z.enum(["pests", "rotten", "expired", "dirty_storage", "no_licence", "records", "sickness", "other"]);
export const findingCategory = z.enum(["pests", "rotten", "expired", "dirty_storage", "no_licence", "records", "other"]);
export const lat = z.number().min(17.1).max(17.75);
export const lng = z.number().min(78.1).max(78.8);

export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const signUploadSchema = z
  .object({
    purpose: z.enum(["report", "corrective", "claim", "checkin"]),
    mime: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
    size: z.number().int().min(100).max(MAX_UPLOAD_BYTES),
  })
  .strict()
  .refine((v) => (v.purpose !== "report" && v.purpose !== "checkin") || v.mime !== "application/pdf", { message: "Reports need a photo", path: ["mime"] });

export const reportSchema = z
  .object({
    restaurantId: uuid,
    category: reportCategory,
    description: text(10, 1500),
    isSickness: z.boolean(),
    showName: z.boolean(),
    displayName: text(2, 60).optional(),
    photoPath: z.string().regex(/^report\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/).optional(),
    photoDhash: z.string().regex(/^[0-9a-f]{16}$/).optional(),
    deviceLat: lat.optional(),
    deviceLng: lng.optional(),
    turnstileToken: z.string().max(2048).optional(),
    consent: z.literal(true),
  })
  .strict();

/** "Is it open?" check-in. The device position is required: the database refuses check-ins away from the outlet. */
export const checkinSchema = z
  .object({
    restaurantId: uuid,
    isOpen: z.boolean(),
    lat,
    lng,
    photoPath: z.string().regex(/^checkin\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/).optional(),
  })
  .strict();

export const claimSchema = z
  .object({
    restaurantId: uuid,
    fssaiLicence: z.string().regex(/^[0-9]{14}$/, "FSSAI licence numbers are 14 digits"),
    evidencePath: z.string().regex(/^claim\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/),
  })
  .strict();

export const responseSchema = z.object({ signalId: uuid, body: text(10, 2000) }).strict();
export const correctiveSchema = z
  .object({
    signalId: uuid,
    description: text(10, 1500),
    proofPath: z.string().regex(/^corrective\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/),
  })
  .strict();
/** Owner upload of the authority's order revoking a licence suspension. */
export const revocationOrderSchema = z
  .object({
    signalId: uuid,
    description: text(10, 1500),
    proofPath: z.string().regex(/^corrective\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/),
  })
  .strict();
/** Inspector/admin decision on a revocation order. Approving needs the official source (https). */
export const revocationDecisionSchema = z
  .object({
    actionId: uuid,
    approve: z.boolean(),
    sourceUrl: z.string().trim().max(500).regex(/^https:\/\/\S{4,}$/, "Use the https:// link of the official record").optional(),
  })
  .strict()
  .refine((v) => !v.approve || !!v.sourceUrl, { message: "The official source URL is required to approve", path: ["sourceUrl"] });
export const appealSchema = z.object({ signalId: uuid, grounds: text(20, 3000) }).strict();

export const inspectionSchema = z
  .object({
    restaurantId: uuid,
    inspectedOn: z.string().date(),
    hygieneScorePct: z.number().int().min(0).max(100).optional(),
    findings: z.array(z.object({ category: findingCategory, note: text(3, 500) }).strict()).max(20),
    verifyCorrectiveIds: z.array(uuid).max(20).default([]),
    notes: text(0, 2000).optional(),
    lat: lat.optional(),
    lng: lng.optional(),
  })
  .strict();

export const moderateSchema = z
  .object({
    itemType: z.enum(["citizen_report", "business_response", "corrective_action", "claim", "open_while_suspended"]),
    itemId: uuid,
    approve: z.boolean(),
  })
  .strict();
export const appealDecisionSchema = z.object({ appealId: uuid, uphold: z.boolean(), resolution: text(10, 2000) }).strict();

export const followSchema = z
  .object({
    restaurantId: uuid.optional(),
    areaId: uuid.optional(),
    channel: z.enum(["email", "telegram"]).default("email"),
  })
  .strict()
  .refine((v) => !!v.restaurantId !== !!v.areaId, { message: "Follow either a restaurant or an area" });

export const takedownSchema = z
  .object({
    name: text(2, 120),
    email: z.string().trim().email().max(200),
    relationship: z.enum(["data_principal", "business_owner", "legal_representative", "other"]),
    targetUrl: text(5, 500),
    reason: text(20, 4000),
    turnstileToken: z.string().max(2048).optional(),
  })
  .strict();

export const listQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  area: z.string().regex(/^[a-z0-9-]{2,60}$/).optional(),
  min_score: z.coerce.number().min(0).max(100).optional(),
  max_score: z.coerce.number().min(0).max(100).optional(),
  caterer: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

/**
 * Account passwords. Supabase enforces the 8-character minimum too (auth config); this adds the rest so
 * users get the message before a round trip. Passphrases of 15+ characters skip the character-mix rule.
 */
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters") // bcrypt ignores bytes beyond 72
  .refine((p) => p.length >= 15 || (/[a-z]/i.test(p) && /[0-9]/.test(p)), "Mix letters and numbers, or use a 15+ character passphrase")
  .refine((p) => !/^(.)\1+$/.test(p) && !/^(password|12345678|qwerty)/i.test(p), "That password is too easy to guess");

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);
export const credentialsSchema = z.object({ email: emailSchema, password: passwordSchema }).strict();

export const profileUpdateSchema = z
  .object({
    displayName: z.string().trim().max(60).nullable(),
    homeAreaId: uuid.nullable(),
    preferredLocale: z.enum(["en", "hi", "te", "ur"]).nullable(),
  })
  .strict();

export const deleteAccountSchema = z.object({ confirm: z.literal("DELETE") }).strict();
