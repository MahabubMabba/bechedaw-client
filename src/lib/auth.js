import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { getMongoDb } from "./mongo";

const db = await getMongoDb();

function normalizeOrigin(value) {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `https://${trimmed}`;
}

const authBaseUrl =
  normalizeOrigin(process.env.BETTER_AUTH_URL) ||
  normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL) ||
  normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  normalizeOrigin(process.env.VERCEL_URL) ||
  "http://localhost:3000";

const trustedOrigins = [
  ...new Set(
    [
      ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || "").split(","),
      authBaseUrl,
      process.env.NEXT_PUBLIC_APP_URL || "",
      process.env.VERCEL_PROJECT_PRODUCTION_URL || "",
      process.env.VERCEL_URL || "",
    ]
      .map(normalizeOrigin)
      .filter(Boolean)
  ),
];

const socialProviders = {};
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  };
}

export const auth = betterAuth({
  appName: "Bechedaw.com",
  baseURL: authBaseUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins,
  database: mongodbAdapter(db, { usePlural: true }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
    autoSignIn: true,
  },
  socialProviders,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },
  user: {
    modelName: "user",
    additionalFields: {
      // input: false keeps these fields server-managed: a client can never set
      // or update its own role, seller status, or ban flag through auth calls.
      role: { type: "string", required: false, defaultValue: "user", input: false },
      sellerStatus: { type: "string", required: false, defaultValue: null, input: false },
      phone: { type: "string", required: false, defaultValue: "", input: false },
      address: { type: "string", required: false, defaultValue: "", input: false },
      businessName: { type: "string", required: false, defaultValue: "", input: false },
      businessDescription: { type: "string", required: false, defaultValue: "", input: false },
      isBanned: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    jwt({
      jwt: {
        expirationTime: "1h",
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          name: user.name,
        }),
      },
    }),
    // nextCookies must be the last plugin so cookies set in server actions are forwarded.
    nextCookies(),
  ],
});
