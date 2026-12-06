import mongoose from 'mongoose';

/**
 * Checks if a MongoDB URI already specifies a database name in its path.
 */
const hasDbNameInUri = (uri) => {
  try {
    // Strip scheme (mongodb:// or mongodb+srv://) and authority up to first '/'
    const withoutScheme = uri.replace(/^mongodb(\+srv)?:\/\//, '');
    const slashIndex = withoutScheme.indexOf('/');
    if (slashIndex === -1) return false;
    const pathPart = withoutScheme.slice(slashIndex + 1).split('?')[0].trim();
    return pathPart.length > 0;
  } catch {
    return false;
  }
};

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI environment variable is not defined');
    }

    const options = {
      serverSelectionTimeoutMS: 10000,
    };

    // If Atlas/MongoDB URI does not include a database name (e.g. ends with '.mongodb.net/'),
    // default to MONGODB_DB_NAME or 'website_monitor' instead of MongoDB's default 'test' db.
    if (!hasDbNameInUri(mongoUri)) {
      options.dbName = process.env.MONGODB_DB_NAME || 'website_monitor';
    }

    const conn = await mongoose.connect(mongoUri, options);
    console.log(`[MongoDB] Connected successfully: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`[MongoDB Connection Error] ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
