/** Checkout validation shared by the client form and the server endpoint. */
import { z } from "zod";
import { shippingCountries } from "@/config/site";

export const checkoutSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()./-]{7,20}$/),
  fullName: z.string().trim().min(2).max(120),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("")),
  postalCode: z.string().trim().min(3).max(12).regex(/^[A-Za-z0-9 -]+$/),
  city: z.string().trim().min(2).max(80),
  country: z.enum(shippingCountries),
  method: z.string().min(1).max(40),
  pickupPoint: z
    .object({ id: z.string().max(60), carrier: z.string().max(20), name: z.string().max(120), address: z.string().max(200) })
    .nullable()
    .optional(),
  payment: z.enum(["card", "wallet", "later"]),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  terms: z.literal(true),
  locale: z.string(),
  lines: z.array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(99) })).min(1).max(100),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const contactStep = checkoutSchema.pick({ email: true, phone: true });
export const addressStep = checkoutSchema.pick({ fullName: true, line1: true, line2: true, postalCode: true, city: true, country: true, method: true });
