import mongoose from 'mongoose';
import { env } from './env';

let isConnecting = false;
let retryTimer: NodeJS.Timeout | null = null;
let lastDbError: string | null = null;

mongoose.set('strictQuery', true);

mongoose.connection.on('connected', () => {
  lastDbError = null;
  if (!env.isTest) {
    console.log('[DB] MongoDB connection established');
  }
});

mongoose.connection.on('error', (err) => {
  lastDbError = err instanceof Error ? err.message : 'Unknown MongoDB error';
  if (!env.isTest) {
    console.error('[DB] MongoDB connection error:', lastDbError);
  }
});

mongoose.connection.on('disconnected', () => {
  if (!env.isTest) {
    console.warn('[DB] MongoDB disconnected');
  }
});

export const connectDatabase = async (uriOverride?: string): Promise<boolean> => {
  const uri = uriOverride || env.mongodbUri;

  if (!uri) {
    lastDbError = 'MONGODB_URI is not configured';
    if (!env.isTest) {
      console.warn('[DB] MONGODB_URI not set; running without active database connection until configured.');
    }
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (isConnecting) {
    return false;
  }

  isConnecting = true;
  try {
    await mongoose.connect(uri, {
      maxPoolSize: 20,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000,
      family: 4,
    });
    isConnecting = false;
    return true;
  } catch (error) {
    isConnecting = false;
    lastDbError = error instanceof Error ? error.message : 'Database connection failed';
    if (!env.isTest) {
      console.error('[DB] Failed to connect to MongoDB:', lastDbError);
      scheduleReconnect(uri);
    }
    return false;
  }
};

const scheduleReconnect = (uri: string): void => {
  if (retryTimer || env.isTest) return;
  retryTimer = setTimeout(async () => {
    retryTimer = null;
    if (mongoose.connection.readyState === 0) {
      await connectDatabase(uri);
    }
  }, 15000);
};

export const disconnectDatabase = async (): Promise<void> => {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export const getDatabaseHealth = () => {
  const stateMap: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const state = stateMap[mongoose.connection.readyState] || 'unknown';
  return {
    status: mongoose.connection.readyState === 1 ? 'up' : 'degraded',
    state,
    ...(lastDbError && mongoose.connection.readyState !== 1 ? { detail: 'Database temporarily unavailable' } : {}),
  };
};
