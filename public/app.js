// Passkey Debug Tool - Main Application Logic
class PasskeyDebugTool {
    constructor() {
        this.currentUser = null;
        this.apiBase = '/api/passkey';
        this.init();
    }

    init() {
        console.log('🔐 Passkey Debug Tool initialized');
        this.checkHealth();
    }

    // Utility functions
    showStatus(elementId, message, type = 'info') {
        const element = document.getElementById(elementId);
        element.textContent = message;
        element.className = `status ${type}`;
        element.classList.remove('hidden');
    }

    hideStatus(elementId) {
        const element = document.getElementById(elementId);
        element.classList.add('hidden');
    }

    clearAllStatus() {
        ['regStatus', 'authStatus', 'systemStatus'].forEach(id => {
            this.hideStatus(id);
        });
    }

    // API helper
    async apiCall(endpoint, data = null) {
        try {
            const options = {
                method: data ? 'POST' : 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            };

            if (data) {
                options.body = JSON.stringify(data);
            }

            const response = await fetch(`${this.apiBase}${endpoint}`, options);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || `HTTP ${response.status}`);
            }

            return result;
        } catch (error) {
            console.error(`API Error (${endpoint}):`, error);
            throw error;
        }
    }

    // Health check
    async checkHealth() {
        try {
            this.showStatus('systemStatus', 'Checking system health...', 'info');
            const response = await fetch('/health');
            const data = await response.json();
            
            if (response.ok) {
                this.showStatus('systemStatus', `✅ System healthy - ${data.timestamp}`, 'success');
            } else {
                this.showStatus('systemStatus', '❌ System unhealthy', 'error');
            }
        } catch (error) {
            this.showStatus('systemStatus', `❌ Health check failed: ${error.message}`, 'error');
        }
    }

    // User availability check
    async checkUserAvailability() {
        const userId = document.getElementById('regUserId').value.trim();
        const displayName = document.getElementById('regDisplayName').value.trim();

        if (!userId) {
            this.showStatus('regStatus', '❌ Please enter a User ID', 'error');
            return;
        }

        try {
            this.showStatus('regStatus', 'Checking user availability...', 'info');
            const result = await this.apiCall('/check-user', { userId });
            
            if (result.available) {
                this.showStatus('regStatus', `✅ ${result.message}`, 'success');
            } else {
                this.showStatus('regStatus', `❌ ${result.message}`, 'error');
            }
        } catch (error) {
            this.showStatus('regStatus', `❌ Error: ${error.message}`, 'error');
        }
    }

    // Start registration process
    async startRegistration() {
        const userId = document.getElementById('regUserId').value.trim();
        const displayName = document.getElementById('regDisplayName').value.trim();

        if (!userId || !displayName) {
            this.showStatus('regStatus', '❌ Please enter both User ID and Display Name', 'error');
            return;
        }

        try {
            this.showStatus('regStatus', 'Starting registration...', 'info');
            
            // Step 1: Get registration options from server
            const options = await this.apiCall('/register', { userId, displayName });
            
            // Step 2: Convert options to WebAuthn format
            console.log('📋 Server response received');
            
            // Validate the response structure
            if (!options.challenge) {
                throw new Error('Server response missing challenge');
            }
            if (!options.user || !options.user.id) {
                throw new Error('Server response missing user data');
            }
            
            // Use the options directly from server (no conversion needed)
            const publicKeyCredentialCreationOptions = options;
            
            console.log('🔐 WebAuthn options prepared');

            // Step 3: Create credentials using WebAuthn
            console.log('🚀 Starting WebAuthn registration...');

            const credential = await SimpleWebAuthnBrowser.startRegistration({ optionsJSON: publicKeyCredentialCreationOptions });
            console.log('✅ WebAuthn registration completed:', credential);
            
            // Step 4: Verify registration with server
            console.log('📤 Sending credential to server for verification:', credential);
            const verification = await this.apiCall('/register-verify', {
                userId,
                response: credential
            });
            console.log('📥 Server verification response:', verification);

            if (verification.success) {
                this.showStatus('regStatus', `✅ Registration successful! Welcome ${verification.user.displayName}`, 'success');
                this.currentUser = verification.user;
                this.showUserInfo();
            } else {
                this.showStatus('regStatus', '❌ Registration verification failed', 'error');
            }

        } catch (error) {
            this.showStatus('regStatus', `❌ Registration failed: ${error.message}`, 'error');
        }
    }

    // Start authentication process
    async startAuthentication() {
        const userId = document.getElementById('authUserId').value.trim();

        if (!userId) {
            this.showStatus('authStatus', '❌ Please enter a User ID', 'error');
            return;
        }

        try {
            this.showStatus('authStatus', 'Starting authentication...', 'info');
            
            // Step 1: Get authentication options from server
            const options = await this.apiCall('/authenticate', { userId });
            
            // Step 2: Use options directly from server (no conversion needed)
            const publicKeyCredentialRequestOptions = options;

            // Step 3: Get credentials using WebAuthn
            const credential = await SimpleWebAuthnBrowser.startAuthentication({ optionsJSON: publicKeyCredentialRequestOptions });
            
            // Step 4: Verify authentication with server
            const verification = await this.apiCall('/authenticate-verify', {
                userId,
                response: credential
            });

            if (verification.success) {
                this.showStatus('authStatus', `✅ Authentication successful! Welcome back ${verification.user.displayName}`, 'success');
                this.currentUser = verification.user;
                this.showUserInfo();
            } else {
                this.showStatus('authStatus', '❌ Authentication verification failed', 'error');
            }

        } catch (error) {
            this.showStatus('authStatus', `❌ Authentication failed: ${error.message}`, 'error');
        }
    }

    // Logout
    async logout() {
        try {
            if (this.currentUser) {
                await this.apiCall('/logout', { userId: this.currentUser.userId });
            }
            
            this.currentUser = null;
            this.hideUserInfo();
            this.clearAllStatus();
            
            // Clear form fields
            document.getElementById('regUserId').value = '';
            document.getElementById('regDisplayName').value = '';
            document.getElementById('authUserId').value = '';
            
            console.log('🔓 User logged out');
        } catch (error) {
            console.error('Logout error:', error);
        }
    }

    // Show user information
    showUserInfo() {
        if (!this.currentUser) return;
        
        const userInfo = document.getElementById('userInfo');
        const userDetails = document.getElementById('userDetails');
        
        userDetails.innerHTML = `
            <p><strong>User ID:</strong> ${this.currentUser.userId}</p>
            <p><strong>Display Name:</strong> ${this.currentUser.displayName}</p>
            <p><strong>Status:</strong> Authenticated</p>
        `;
        
        userInfo.classList.remove('hidden');
    }

    // Hide user information
    hideUserInfo() {
        const userInfo = document.getElementById('userInfo');
        userInfo.classList.add('hidden');
    }

    // Utility: Convert base64 to ArrayBuffer (handles URL-safe base64)
    base64ToArrayBuffer(base64) {
        try {
            // Convert URL-safe base64 to standard base64
            const standardBase64 = base64.replace(/-/g, '+').replace(/_/g, '/');
            // Add padding if needed
            const paddedBase64 = standardBase64 + '='.repeat((4 - standardBase64.length % 4) % 4);
            
            const binaryString = window.atob(paddedBase64);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            return bytes.buffer;
        } catch (error) {
            console.warn('⚠️ Base64 conversion failed, using original string:', error);
            // Return the original string if conversion fails
            return base64;
        }
    }
}

// Global functions for button onclick handlers
let passkeyTool;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Check if SimpleWebAuthnBrowser is available
        if (typeof SimpleWebAuthnBrowser === 'undefined') {
            throw new Error('SimpleWebAuthnBrowser library not loaded. Please check the console for errors.');
        }
        
        passkeyTool = new PasskeyDebugTool();
        console.log('✅ Passkey Debug Tool initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize Passkey Debug Tool:', error);
        document.body.innerHTML = `
            <div style="padding: 20px; text-align: center; font-family: Arial, sans-serif;">
                <h1>❌ Initialization Error</h1>
                <p>Failed to load the WebAuthn library: ${error.message}</p>
                <p>Please check the browser console for more details.</p>
                <button onclick="location.reload()" style="padding: 10px 20px; margin: 10px;">Reload Page</button>
            </div>
        `;
    }
});

// Global functions
function checkUserAvailability() {
    passkeyTool.checkUserAvailability();
}

function startRegistration() {
    passkeyTool.startRegistration();
}

function startAuthentication() {
    passkeyTool.startAuthentication();
}

function logout() {
    passkeyTool.logout();
}

function clearStatus() {
    passkeyTool.clearAllStatus();
}

function checkHealth() {
    passkeyTool.checkHealth();
}
