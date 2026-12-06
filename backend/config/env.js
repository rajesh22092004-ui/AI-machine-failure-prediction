import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load unified root .env file shared by frontend and backend
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Map APP_ENV -> NODE_ENV for backend when not set by host (avoids Vite .env NODE_ENV warning)
if (!process.env.NODE_ENV && process.env.APP_ENV) {
  process.env.NODE_ENV = process.env.APP_ENV;
}
