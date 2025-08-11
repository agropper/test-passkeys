import nano from 'nano';

export class DatabaseClient {
  constructor() {
    const url = process.env.CLOUDANT_URL;
    const username = process.env.CLOUDANT_USERNAME;
    const password = process.env.CLOUDANT_PASSWORD;
    
    if (!url || !username || !password) {
      throw new Error('Missing required Cloudant environment variables');
    }
    
    // Create authenticated connection
    const authUrl = url.replace('https://', `https://${username}:${password}@`);
    this.db = nano(authUrl);
    
    console.log('🔗 Database client initialized');
  }

  async testConnection() {
    try {
      const info = await this.db.info();
      console.log(`✅ Connected to Cloudant: ${info.version}`);
      return true;
    } catch (error) {
      console.error('❌ Database connection failed:', error);
      return false;
    }
  }

  async createDatabase(dbName) {
    try {
      await this.db.db.create(dbName);
      console.log(`✅ Database '${dbName}' created`);
      return true;
    } catch (error) {
      if (error.statusCode === 412) {
        console.log(`✅ Database '${dbName}' already exists`);
        return true;
      } else {
        console.error(`❌ Failed to create database '${dbName}':`, error);
        throw error;
      }
    }
  }

  async saveDocument(dbName, document) {
    try {
      const db = this.db.use(dbName);
      const result = await db.insert(document);
      return {
        id: result.id,
        rev: result.rev,
        ok: result.ok
      };
    } catch (error) {
      console.error(`❌ Failed to save document to '${dbName}':`, error);
      throw error;
    }
  }

  async getDocument(dbName, documentId) {
    try {
      const db = this.db.use(dbName);
      return await db.get(documentId);
    } catch (error) {
      if (error.statusCode === 404) {
        return null;
      }
      console.error(`❌ Failed to get document from '${dbName}':`, error);
      throw error;
    }
  }

  async getAllDocuments(dbName) {
    try {
      const db = this.db.use(dbName);
      const result = await db.list({ include_docs: true });
      return result.rows.map(row => row.doc);
    } catch (error) {
      console.error(`❌ Failed to get all documents from '${dbName}':`, error);
      throw error;
    }
  }

  async deleteDocument(dbName, documentId) {
    try {
      const db = this.db.use(dbName);
      const doc = await db.get(documentId);
      const result = await db.destroy(documentId, doc._rev);
      return result;
    } catch (error) {
      console.error(`❌ Failed to delete document from '${dbName}':`, error);
      throw error;
    }
  }
}

export const createDatabaseClient = () => {
  return new DatabaseClient();
};
