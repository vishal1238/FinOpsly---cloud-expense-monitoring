import mongoose from 'mongoose';

/**
 * Connect to MongoDB using MONGODB_URI.
 * Returns true if connected, false if connection failed (allowing graceful handling).
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    console.warn('[DB] MONGODB_URI is not set.');
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 4000,
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (err) {
    console.error(`[DB] MongoDB connection error: ${err.message}`);
    return false;
  }
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}
