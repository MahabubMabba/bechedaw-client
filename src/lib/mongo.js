import { MongoClient } from "mongodb";

// Reuse one MongoDB connection across Next.js hot reloads in development.
const globalForMongo = globalThis;

export async function getMongoDb() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }
  if (!globalForMongo.__bechedawMongo) {
    globalForMongo.__bechedawMongo = { client: new MongoClient(process.env.MONGODB_URI), dbPromise: null };
  }
  const holder = globalForMongo.__bechedawMongo;
  if (!holder.dbPromise) {
    holder.dbPromise = holder.client
      .connect()
      .then((client) => client.db(process.env.DB_NAME || "bechedaw"))
      .catch((error) => {
        holder.dbPromise = null;
        throw error;
      });
  }
  return holder.dbPromise;
}
