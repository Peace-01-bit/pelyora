import { z } from "zod";

export const accountSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(100),
  phone: z.string().trim().min(7, "Enter a valid phone number.").max(24),
  email: z.email("Enter a valid email address.").max(254),
  country: z.string().trim().min(2, "Choose your country.").max(80),
  password: z.string().min(10, "Use at least 10 characters.").max(128),
});

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(100),
  type: z.string().trim().min(2).max(80),
  gender: z.enum(["women", "men", "unisex"]),
  tag: z.string().trim().min(2).max(40),
  size: z.coerce.number().int().positive().max(2000),
  price: z.coerce.number().int().positive().max(100_000_000),
  tone: z.enum(["amber", "smoke", "rose", "plum", "cream"]),
  description: z.string().trim().min(8).max(500),
  top: z.string().trim().min(2).max(160),
  heart: z.string().trim().min(2).max(160),
  base: z.string().trim().min(2).max(160),
  wear: z.string().trim().min(8).max(300),
});

export type AccountInput = z.infer<typeof accountSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ProductInput = z.infer<typeof productSchema>;
