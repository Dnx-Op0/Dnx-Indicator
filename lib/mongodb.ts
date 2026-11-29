import "server-only";

import { MongoClient, type Db } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  dnxMongoClient?: MongoClient;
  dnxMongoDatabase?: Promise<Db>;
};

export async function getMongoDatabase(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MongoDB is not configured. Set MONGODB_URI in the deployment environment.");
  }

  if (!globalForMongo.dnxMongoDatabase) {
    const client = globalForMongo.dnxMongoClient ?? new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
    globalForMongo.dnxMongoClient = client;
    globalForMongo.dnxMongoDatabase = client.connect().then((connected) =>
      connected.db(process.env.MONGODB_DATABASE || undefined)
    ).catch((error) => {
      globalForMongo.dnxMongoDatabase = undefined;
      throw error;
    });
  }

  return globalForMongo.dnxMongoDatabase;
}
