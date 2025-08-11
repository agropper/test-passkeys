# Passkey Debug Tool

A simple debug tool for testing passkeys in a Cloudant environment. This project demonstrates a complete WebAuthn passkey flow with registration and authentication.

## 🚀 Features

- **User Registration**: Create new users with passkey credentials
- **User Authentication**: Authenticate existing users with their passkeys
- **Cloudant Integration**: Store user data and credentials in IBM Cloudant
- **Debug Interface**: Simple HTML/JS frontend for testing
- **Comprehensive Logging**: Detailed server-side logging for debugging

## 🛠️ Setup

### Prerequisites

- Node.js 18+ (ES modules support)
- IBM Cloudant account and credentials
- Modern browser with WebAuthn support

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/agropper/test-passkeys.git
   cd test-passkeys
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the root directory:
   ```env
   CLOUDANT_URL=https://your-account.cloudant.com
   CLOUDANT_USERNAME=your-username
   CLOUDANT_PASSWORD=your-password
   NODE_ENV=development
   PORT=3001
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Access the application**
   - Main app: http://localhost:3001
   - Health check: http://localhost:3001/health

## 🔑 How It Works

### 1. User Registration Flow
1. User enters User ID and Display Name
2. Server generates registration options using `generateRegistrationOptions()`
3. Browser creates credentials via WebAuthn API
4. Server verifies registration response using `verifyRegistrationResponse()`
5. User credentials are stored in Cloudant

### 2. User Authentication Flow
1. User enters User ID
2. Server generates authentication options using `generateAuthenticationOptions()`
3. Browser authenticates via WebAuthn API
4. Server verifies authentication response using `verifyAuthenticationResponse()`
5. User is authenticated and counter is updated

## 🐛 Common Issues & Solutions

### Console Warnings About WebAuthn Library

**Problem**: Browser console shows warnings like:
```
startRegistration() was not called correctly. It will try to continue with the provided options, but this call should be refactored to use the expected call structure instead.
```

**Solution**: The WebAuthn library expects options to be passed in a specific format:
```javascript
// ❌ Wrong way (causes warnings)
const credential = await SimpleWebAuthnBrowser.startRegistration(options);

// ✅ Correct way (no warnings)
const credential = await SimpleWebAuthnBrowser.startRegistration({ optionsJSON: options });
```

### Authentication Verification Fails

**Problem**: Server error during authentication verification:
```
Error: Must declare either "leafCert" or "credentialPublicKey"
```

**Solution**: The `verifyAuthenticationResponse` function expects the credential object with specific property names:

```javascript
// ❌ Wrong property names
const credentialObj = {
  credentialPublicKey: publicKeyData,
  credentialID: idData,
  counter: counterValue
};

// ✅ Correct property names
const credentialObj = {
  publicKey: publicKeyData,      // Must be 'publicKey', not 'credentialPublicKey'
  id: idData,                    // Must be 'id', not 'credentialID'
  counter: counterValue          // Must be 'counter'
};

// ❌ Wrong parameter name
verifyAuthenticationResponse({
  authenticator: credentialObj   // Wrong parameter name
});

// ✅ Correct parameter name
verifyAuthenticationResponse({
  credential: credentialObj      // Must be 'credential', not 'authenticator'
});
```

## 📁 Project Structure

```
test-passkeys/
├── server.js                 # Main Express server
├── package.json             # Dependencies and scripts
├── .env                     # Environment variables (create this)
├── public/                  # Frontend files
│   ├── index.html          # Main HTML interface
│   ├── app.js              # Frontend JavaScript logic
│   └── simplewebauthn-browser.js  # WebAuthn library
└── src/
    ├── routes/
    │   └── passkey-routes.js    # Passkey API endpoints
    └── utils/
        └── database-client.js    # Cloudant database client
```

## 🔧 API Endpoints

### Registration
- `POST /api/passkey/register` - Generate registration options
- `POST /api/passkey/register-verify` - Verify registration response

### Authentication
- `POST /api/passkey/authenticate` - Generate authentication options
- `POST /api/passkey/authenticate-verify` - Verify authentication response

### Utilities
- `GET /health` - Server health check
- `GET /test-env` - Test environment variables
- `GET /test-db` - Test database connection
- `GET /test-webauthn` - Test WebAuthn library

## 🗄️ Database Schema

Users are stored in the `debug_users` collection with the following structure:

```json
{
  "_id": "user123",
  "userId": "user123",
  "displayName": "John Doe",
  "credentialID": "base64-encoded-credential-id",
  "credentialPublicKey": "Uint8Array-stored-as-object",
  "counter": 0,
  "transports": ["hybrid", "internal"],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

## 🧪 Testing

1. **Start the server**: `npm start`
2. **Open browser**: Navigate to http://localhost:3001
3. **Register a user**: Enter User ID and Display Name, click "Register"
4. **Authenticate**: Enter the same User ID, click "Authenticate"
5. **Check logs**: Monitor server console for detailed debugging information

## 🚨 Troubleshooting

### Registration Fails
- Check browser console for WebAuthn errors
- Verify Cloudant credentials in `.env` file
- Check server logs for database connection issues

### Authentication Fails
- Ensure user was registered successfully
- Check that credentials are properly stored in database
- Verify the credential object structure matches library expectations

### Console Warnings
- Ensure WebAuthn library calls use `{ optionsJSON: options }` format
- Check that all required properties are present in options objects

## 📚 Dependencies

- `@simplewebauthn/browser` - Frontend WebAuthn library
- `@simplewebauthn/server` - Backend WebAuthn library
- `express` - Web server framework
- `nano` - Cloudant/CouchDB client
- `helmet` - Security middleware
- `cors` - Cross-origin resource sharing
- `dotenv` - Environment variable management

## 🔒 Security Notes

- This is a **debug tool** - not suitable for production use
- CSP is disabled for development (`contentSecurityPolicy: false`)
- No rate limiting or input validation implemented
- Store sensitive credentials securely in production

## 📖 Resources

- [WebAuthn Specification](https://www.w3.org/TR/webauthn/)
- [SimpleWebAuthn Documentation](https://simplewebauthn.dev/)
- [IBM Cloudant Documentation](https://cloud.ibm.com/docs/Cloudant)
- [WebAuthn Browser Support](https://caniuse.com/webauthn)
