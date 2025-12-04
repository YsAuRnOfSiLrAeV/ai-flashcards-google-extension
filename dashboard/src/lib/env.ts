import { z } from 'zod';

const envSchema = z.object({
  OPENROUTER_API_KEY: z.string().min(10),
  DATABASE_URL: z.string().url(),
  TELEMETRY_SECRET: z.string().min(10),
  GUMROAD_PRODUCT_ID: z.string().min(3),
  GUMROAD_VERIFY_URL: z.string().url(),
});

export const env = envSchema.parse({
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  DATABASE_URL: process.env.DATABASE_URL,
  TELEMETRY_SECRET: process.env.TELEMETRY_SECRET,
  GUMROAD_PRODUCT_ID: process.env.GUMROAD_PRODUCT_ID,
  GUMROAD_VERIFY_URL: process.env.GUMROAD_VERIFY_URL,
});