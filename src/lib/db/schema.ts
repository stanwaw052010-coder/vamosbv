import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, index, uniqueIndex, primaryKey } from "drizzle-orm/sqlite-core";
import type { LocalizedText } from "@/lib/i18n/config";
import type { RenderSpec } from "@/lib/renders/types";

/** Money is always stored in euro cents (integers). */

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
};

// ─── Customers, staff & sessions ──────────────────────────────────────────
export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    role: text("role", { enum: ["customer", "staff", "admin"] }).notNull().default("customer"),
    locale: text("locale").notNull().default("en"),
    /** Set once the customer opens the confirmation link sent to this address (or resets the password by email). */
    emailVerifiedAt: integer("email_verified_at", { mode: "timestamp" }),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256 of the cookie token
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** One-time password reset links; the token itself is only ever sent by email (stored as sha256). */
export const passwordResets = sqliteTable(
  "password_resets",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index("password_resets_user_idx").on(t.userId)],
);

/** One-time email confirmation links; the token itself is only ever sent by email (stored as sha256). */
export const emailVerifications = sqliteTable(
  "email_verifications",
  {
    id: text("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /** The address the link was sent to: the link only confirms that exact address. */
    email: text("email").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index("email_verifications_user_idx").on(t.userId)],
);

export const addresses = sqliteTable("addresses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  line1: text("line1").notNull(),
  line2: text("line2"),
  postalCode: text("postal_code").notNull(),
  city: text("city").notNull(),
  country: text("country").notNull(),
  phone: text("phone"),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
});

// ─── Catalog ──────────────────────────────────────────────────────────────
export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    parentId: integer("parent_id"),
    name: text("name", { mode: "json" }).$type<LocalizedText>().notNull(),
    description: text("description", { mode: "json" }).$type<LocalizedText>(),
    /** Attribute keys used as filters on this category page (see lib/catalog/attributes). */
    filters: text("filters", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    /** Render used for category tiles when no image is uploaded. */
    art: text("art", { mode: "json" }).$type<RenderSpec>(),
    image: text("image"),
    position: integer("position").notNull().default(0),
    visible: integer("visible", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (t) => [uniqueIndex("categories_slug_idx").on(t.slug)],
);

export const brands = sqliteTable(
  "brands",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description", { mode: "json" }).$type<LocalizedText>(),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [uniqueIndex("brands_slug_idx").on(t.slug)],
);

export type SpecValue = string | number | string[];

export const products = sqliteTable(
  "products",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    brandId: integer("brand_id").notNull().references(() => brands.id),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    tagline: text("tagline", { mode: "json" }).$type<LocalizedText>(),
    description: text("description", { mode: "json" }).$type<LocalizedText>(),
    /** Price including VAT, in cents. */
    price: integer("price").notNull(),
    /** Previous price (strike-through) when the product is discounted. */
    compareAtPrice: integer("compare_at_price"),
    /** Strings only: price of one racket's worth of this string in the stringing service (cents). Null = use the "set" variant price. */
    stringingPrice: integer("stringing_price"),
    /** Technical specifications keyed by attribute key. */
    specs: text("specs", { mode: "json" }).$type<Record<string, SpecValue>>().notNull().default(sql`'{}'`),
    /** Name of the variant axis, e.g. "grip", "size", "pack", "gauge"; null when single variant. */
    optionKey: text("option_key"),
    colorName: text("color_name"),
    colorHex: text("color_hex"),
    /** Products sharing a style group are offered as colourways of each other. */
    styleGroup: text("style_group"),
    status: text("status", { enum: ["active", "draft", "archived"] }).notNull().default("active"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    isNew: integer("is_new", { mode: "boolean" }).notNull().default(false),
    isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("products_slug_idx").on(t.slug),
    uniqueIndex("products_sku_idx").on(t.sku),
    index("products_category_idx").on(t.categoryId),
    index("products_brand_idx").on(t.brandId),
  ],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

export const productVariants = sqliteTable(
  "product_variants",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    /** Value on the product's option axis, e.g. "2" (grip), "42" (EU size), "M". Null for single-variant products. */
    optionValue: text("option_value"),
    /** Optional price override in cents. */
    price: integer("price"),
    stock: integer("stock").notNull().default(0),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId), uniqueIndex("variants_sku_idx").on(t.sku)],
);

export const reviews = sqliteTable(
  "reviews",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body").notNull(),
    status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
    verifiedPurchase: integer("verified_purchase", { mode: "boolean" }).notNull().default(false),
    locale: text("locale").notNull().default("en"),
    ...timestamps,
  },
  (t) => [index("reviews_product_idx").on(t.productId)],
);

export const wishlistItems = sqliteTable(
  "wishlist_items",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

// ─── Orders ───────────────────────────────────────────────────────────────
export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";
export const ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export type ShippingAddress = {
  fullName: string;
  line1: string;
  line2?: string;
  postalCode: string;
  city: string;
  country: string;
};

export type PickupPoint = { id: string; carrier: string; name: string; address: string };

export const orders = sqliteTable(
  "orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    number: text("number").notNull(),
    /** Random token giving guest access to the order confirmation page. */
    accessToken: text("access_token").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    customerName: text("customer_name").notNull(),
    shippingAddress: text("shipping_address", { mode: "json" }).$type<ShippingAddress>().notNull(),
    shippingMethod: text("shipping_method").notNull(),
    shippingCarrier: text("shipping_carrier").notNull(),
    pickupPoint: text("pickup_point", { mode: "json" }).$type<PickupPoint | null>(),
    subtotal: integer("subtotal").notNull(),
    discountTotal: integer("discount_total").notNull().default(0),
    shippingTotal: integer("shipping_total").notNull(),
    total: integer("total").notNull(),
    currency: text("currency").notNull().default("EUR"),
    status: text("status").$type<OrderStatus>().notNull().default("pending_payment"),
    paymentStatus: text("payment_status", { enum: ["unpaid", "paid", "failed", "refunded"] })
      .notNull()
      .default("unpaid"),
    paymentProvider: text("payment_provider").notNull(),
    paymentMethod: text("payment_method").notNull(),
    paymentRef: text("payment_ref"),
    trackingNumber: text("tracking_number"),
    notes: text("notes"),
    locale: text("locale").notNull().default("en"),
    stockCommitted: integer("stock_committed", { mode: "boolean" }).notNull().default(false),
    ...timestamps,
  },
  (t) => [uniqueIndex("orders_number_idx").on(t.number), index("orders_user_idx").on(t.userId)],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    optionLabel: text("option_label"),
    sku: text("sku").notNull(),
    image: text("image"),
    unitPrice: integer("unit_price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export const orderEvents = sqliteTable(
  "order_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    note: text("note"),
    actor: text("actor"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

// ─── Racket stringing service ─────────────────────────────────────────────
export type StringingStatus = "requested" | "received" | "in_progress" | "ready" | "completed" | "cancelled";

/** A string as chosen at booking time (snapshot, so later catalogue edits don't change the job). */
export type StringChoice = { productId: number | null; name: string; gauge: string | null; material: string | null };

/** `onRequest`: the string has no price yet (price on request); `amount` is then 0 and the store confirms the price. */
export type StringingLine = { kind: "labour" | "string" | "overgrip" | "stencil" | "express"; amount: number; onRequest?: boolean };

export type StringingItem = {
  racketBrand: string;
  racketModel: string;
  quantity: number;
  /** "advice": quick booking: the string and tension are agreed with the stringer (no string or tension yet; tensions are 0). */
  mode: "catalog" | "hybrid" | "own" | "advice";
  /** Mains string (also used for the crosses unless the job is a hybrid). Null when the customer brings their own. */
  mains: StringChoice | null;
  crosses: StringChoice | null;
  ownString: string | null;
  /** Tension in kilograms; `unit` is only the customer's display preference. */
  tensionMains: number;
  tensionCrosses: number;
  unit: "kg" | "lbs";
  preStretch: boolean;
  overgrip: boolean;
  stencil: boolean;
  notes: string | null;
  /** Priced on the server: price per racket and its breakdown, in cents. */
  unitPrice: number;
  lines: StringingLine[];
};

export const stringingJobs = sqliteTable(
  "stringing_jobs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    number: text("number").notNull(),
    /** Random token giving guest access to the job status page. */
    accessToken: text("access_token").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    customerName: text("customer_name").notNull(),
    locale: text("locale").notNull().default("en"),
    status: text("status").$type<StringingStatus>().notNull().default("requested"),
    items: text("items", { mode: "json" }).$type<StringingItem[]>().notNull(),
    express: integer("express", { mode: "boolean" }).notNull().default(false),
    dropOff: text("drop_off", { enum: ["store", "post"] }).notNull(),
    returnMethod: text("return_method", { enum: ["store", "post"] }).notNull(),
    returnAddress: text("return_address", { mode: "json" }).$type<ShippingAddress | null>(),
    preferredDate: text("preferred_date"),
    notes: text("notes"),
    rackets: integer("rackets").notNull(),
    subtotal: integer("subtotal").notNull(),
    returnShipping: integer("return_shipping").notNull().default(0),
    total: integer("total").notNull(),
    paymentStatus: text("payment_status", { enum: ["unpaid", "paid"] }).notNull().default("unpaid"),
    paymentMethod: text("payment_method"),
    paidAt: integer("paid_at", { mode: "timestamp" }),
    trackingNumber: text("tracking_number"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("stringing_jobs_number_idx").on(t.number),
    index("stringing_jobs_user_idx").on(t.userId),
    index("stringing_jobs_status_idx").on(t.status),
  ],
);

export const stringingEvents = sqliteTable(
  "stringing_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    jobId: integer("job_id").notNull().references(() => stringingJobs.id, { onDelete: "cascade" }),
    status: text("status").$type<StringingStatus>().notNull(),
    note: text("note"),
    actor: text("actor"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index("stringing_events_job_idx").on(t.jobId)],
);

export type StringingJob = typeof stringingJobs.$inferSelect;
export type StringingEvent = typeof stringingEvents.$inferSelect;

// ─── Content ──────────────────────────────────────────────────────────────
export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    title: text("title", { mode: "json" }).$type<LocalizedText>().notNull(),
    excerpt: text("excerpt", { mode: "json" }).$type<LocalizedText>().notNull(),
    /** Lightweight markdown: ## headings, - lists, **bold**, paragraphs. */
    body: text("body", { mode: "json" }).$type<LocalizedText>().notNull(),
    topic: text("topic").notNull().default("guide"),
    cover: text("cover", { mode: "json" }).$type<RenderSpec>(),
    coverImage: text("cover_image"),
    readingMinutes: integer("reading_minutes").notNull().default(4),
    status: text("status", { enum: ["published", "draft"] }).notNull().default("published"),
    isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
    publishedAt: integer("published_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
    ...timestamps,
  },
  (t) => [uniqueIndex("posts_slug_idx").on(t.slug)],
);

export const contactMessages = sqliteTable("contact_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  topic: text("topic"),
  orderNumber: text("order_number"),
  message: text("message").notNull(),
  locale: text("locale").notNull().default("en"),
  handled: integer("handled", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export const emailOutbox = sqliteTable("email_outbox", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  html: text("html").notNull(),
  text: text("text").notNull(),
  kind: text("kind").notNull(),
  orderId: integer("order_id").references(() => orders.id, { onDelete: "set null" }),
  /** sent = delivered to SMTP; logged = stored only (SMTP not configured); failed = SMTP error */
  status: text("status", { enum: ["sent", "logged", "failed"] }).notNull(),
  error: text("error"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductVariant = typeof productVariants.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Post = typeof posts.$inferSelect;
