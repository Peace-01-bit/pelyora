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

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
});

export const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(100),
  email: z.email("Enter a valid email address.").max(254),
  phone: z.string().trim().min(7, "Enter a valid phone number.").max(24),
  address: z.string().trim().min(6, "Enter your delivery address.").max(240),
  city: z.string().trim().min(2, "Enter your city.").max(80),
  country: z.string().trim().min(2, "Enter your country.").max(80),
});

export const checkoutSchema = z.object({
  customer: checkoutCustomerSchema,
  items: z.array(checkoutItemSchema).min(1, "Your bag is empty.").max(30),
}).superRefine(({ items }, ctx) => {
  const ids = new Set<string>();
  for (const [index, item] of items.entries()) {
    if (ids.has(item.productId)) ctx.addIssue({ code: "custom", path: ["items", index, "productId"], message: "Each perfume should appear once in your bag." });
    ids.add(item.productId);
  }
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutCustomerInput = z.infer<typeof checkoutCustomerSchema>;
