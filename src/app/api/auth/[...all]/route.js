import { toNextJsHandler } from "better-auth/next-js";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { getMongoDb } from "@/lib/mongo";

const handlers = toNextJsHandler(auth);

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function jsonError(message, status = 400, extra = {}) {
  return Response.json({ message, ...extra }, { status });
}

function cleanString(value, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/**
 * Better Auth validates the Origin header on every POST (CSRF protection), so
 * the rewritten request must keep the original origin, cookie and user agent.
 */
function forwardedHeaders(request) {
  const headers = new Headers();
  for (const name of ["origin", "referer", "cookie", "user-agent", "x-forwarded-for", "x-forwarded-host", "x-forwarded-proto"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("content-type", "application/json");
  return headers;
}

/**
 * Sign-up goes through our own validation first. The client may only choose
 * "buyer" or "seller" as an account type; the role itself is written to MongoDB
 * by the server after Better Auth creates the account. Any role field sent by
 * the browser is ignored.
 */
async function handleSignUp(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid request body");
  }

  const name = cleanString(body.name, 80);
  const email = cleanString(body.email, 160).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const accountType = body.accountType === "seller" ? "seller" : "buyer";
  const businessName = cleanString(body.businessName, 80);
  const businessDescription = cleanString(body.businessDescription, 1000);

  if (name.length < 2) return jsonError("Name must be at least 2 characters");
  if (!EMAIL_REGEX.test(email)) return jsonError("Enter a valid email address");
  if (!PASSWORD_REGEX.test(password)) {
    return jsonError("Password must be at least 6 characters and include uppercase and lowercase letters");
  }
  if (accountType === "seller") {
    if (businessName.length < 2) return jsonError("Business or shop name must be at least 2 characters");
    if (businessDescription.length < 20) {
      return jsonError("Tell us a little more about what you sell (at least 20 characters)");
    }
  }

  // Only forward the fields Better Auth needs. Everything else (role, sellerStatus,
  // isBanned, etc.) is ignored by the schema and set below by the server.
  const sanitized = { name, email, password, rememberMe: true };
  if (accountType === "seller") {
    sanitized.name = name;
  }

  const upstreamRequest = new Request(request.url, {
    method: "POST",
    headers: forwardedHeaders(request),
    body: JSON.stringify(sanitized),
  });

  const response = await handlers.POST(upstreamRequest);
  const payload = await response.clone().json().catch(() => null);

  if (response.ok && payload?.user?.id) {
    try {
      const db = await getMongoDb();
      const userId = new ObjectId(String(payload.user.id));
      const now = new Date();

      if (accountType === "seller") {
        await db.collection("users").updateOne(
          { _id: userId },
          {
            $set: {
              role: "seller",
              sellerStatus: "pending",
              businessName,
              businessDescription,
              isBanned: false,
              wishlist: [],
              updatedAt: now,
            },
          }
        );
        await db.collection("sellerApplications").insertOne({
          userId,
          origin: "signup",
          businessName,
          businessDescription,
          nidOrDocument: "",
          status: "pending",
          reviewNote: "",
          reviewedBy: null,
          reviewedAt: null,
          createdAt: now,
          updatedAt: now,
        });
        await db.collection("notifications").insertOne({
          userId,
          type: "seller_application_submitted",
          title: "Seller application received",
          message: "Thanks for applying to sell on Bechedaw. An admin will review your application soon.",
          link: "/dashboard/seller",
          metadata: {},
          isRead: false,
          createdAt: now,
        });
        const admins = await db
          .collection("users")
          .find({ role: "admin", isBanned: { $ne: true } }, { projection: { _id: 1 } })
          .toArray();
        if (admins.length) {
          await db.collection("notifications").insertMany(
            admins.map((admin) => ({
              userId: admin._id,
              type: "seller_application_submitted",
              title: "New seller application",
              message: `${name} (${email}) applied to become a seller.`,
              link: "/dashboard/admin/sellers",
              metadata: {},
              isRead: false,
              createdAt: now,
            }))
          );
        }
      } else {
        await db.collection("users").updateOne(
          { _id: userId },
          {
            $set: {
              role: "user",
              sellerStatus: null,
              isBanned: false,
              wishlist: [],
              updatedAt: now,
            },
          }
        );
        await db.collection("notifications").insertOne({
          userId,
          type: "welcome",
          title: "Welcome to Bechedaw",
          message: "Your account is ready. Explore verified listings or save favourites to your wishlist.",
          link: "/listings",
          metadata: {},
          isRead: false,
          createdAt: now,
        });
      }

      // Reflect the server-assigned role in the response the browser receives.
      if (payload.user) {
        payload.user.role = accountType === "seller" ? "seller" : "user";
        payload.user.sellerStatus = accountType === "seller" ? "pending" : null;
      }
    } catch (error) {
      console.error("Post-signup setup failed:", error);
    }
  }

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return Response.json(payload ?? {}, { status: response.status, headers });
}

/** Block banned accounts from signing in with email/password. */
async function handleSignIn(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return handlers.POST(request);
  }
  const email = cleanString(body.email, 160).toLowerCase();
  if (email) {
    try {
      const db = await getMongoDb();
      const user = await db.collection("users").findOne({ email });
      if (user?.isBanned) {
        return jsonError("Your account has been suspended. Please contact support.", 403);
      }
    } catch (error) {
      console.error("Ban check failed during sign-in:", error);
    }
  }
  const upstreamRequest = new Request(request.url, {
    method: "POST",
    headers: forwardedHeaders(request),
    body: JSON.stringify(body),
  });
  return handlers.POST(upstreamRequest);
}

export async function GET(request) {
  return handlers.GET(request);
}

export async function POST(request) {
  const { pathname } = new URL(request.url);
  if (pathname.endsWith("/sign-up/email")) return handleSignUp(request);
  if (pathname.endsWith("/sign-in/email")) return handleSignIn(request);
  return handlers.POST(request);
}
