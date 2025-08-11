import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP for development/debugging
}));
app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// Basic health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Test endpoint to verify environment variables
app.get('/test-env', (req, res) => {
  res.json({
    cloudantUrl: process.env.CLOUDANT_URL ? 'Set' : 'Missing',
    cloudantUsername: process.env.CLOUDANT_USERNAME ? 'Set' : 'Missing',
    cloudantPassword: process.env.CLOUDANT_PASSWORD ? 'Set' : 'Missing',
    nodeEnv: process.env.NODE_ENV || 'Not set',
    port: process.env.PORT || 'Not set'
  });
});

// Test database connection
app.get('/test-db', async (req, res) => {
  try {
    const { createDatabaseClient } = await import('./src/utils/database-client.js');
    const db = createDatabaseClient();
    const connected = await db.testConnection();
    res.json({ 
      connected, 
      message: connected ? 'Database connection successful' : 'Database connection failed' 
    });
  } catch (error) {
    res.status(500).json({ 
      connected: false, 
      error: error.message,
      stack: error.stack 
    });
  }
});

// Test WebAuthn library
app.get('/test-webauthn', async (req, res) => {
  try {
    const { generateRegistrationOptions } = await import('@simplewebauthn/server');
    
    // Convert string userID to Buffer as required by newer versions
    const userID = Buffer.from('test-user', 'utf8');
    
    const options = await generateRegistrationOptions({
      rpName: 'Test App',
      rpID: 'localhost',
      userID: userID,
      userName: 'test@example.com',
      userDisplayName: 'Test User',
      attestationType: 'none',
    });
    res.json({ 
      success: true, 
      message: 'WebAuthn library working',
      options: options 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message,
      stack: error.stack 
    });
  }
});

// Import and use passkey routes
import passkeyRoutes from './src/routes/passkey-routes.js';
app.use('/api/passkey', passkeyRoutes);

// Serve the main HTML file from public directory
app.get('/', (req, res) => {
  res.sendFile(join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Passkey Test Server running on port ${PORT}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 Main app: http://localhost:${PORT}`);
});

export default app;
