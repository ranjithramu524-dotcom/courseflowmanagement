const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

let memoryServer = null;
let dbMode = 'mongodb';

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/courseflow_sis';
  const allowFallback = process.env.USE_EMBEDDED_MONGO_FALLBACK === 'true';

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3500,
    });
    dbMode = 'external-mongodb';
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return { mode: dbMode, uri: mongoUri };
  } catch (err) {
    if (!allowFallback) {
      console.error('MongoDB connection error:', err.message);
      throw err;
    }

    console.warn(`Primary MongoDB unavailable (${err.message}). Starting embedded persistent MongoDB...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const dbPath = path.join(__dirname, '..', '.mongodb-data');
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(dbPath, { recursive: true });
    }

    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'courseflow_sis',
        dbPath,
        storageEngine: 'wiredTiger',
        launchTimeout: 30000,
      },
    });

    const embeddedUri = memoryServer.getUri();
    await mongoose.connect(embeddedUri);
    dbMode = 'embedded-mongodb';
    console.log(`Embedded MongoDB connected (persistent at ${dbPath})`);
    return { mode: dbMode, uri: embeddedUri };
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

const getDbStatus = () => ({
  mode: dbMode,
  readyState: mongoose.connection.readyState,
  readyStateLabel: ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] || 'unknown',
  name: mongoose.connection.name || 'courseflow_sis',
});

module.exports = { connectDB, disconnectDB, getDbStatus };
