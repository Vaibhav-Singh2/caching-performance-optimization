const CacheStrategy = require('../CacheStrategy');
const redis = require('redis');

// Redis cache strategy
class RedisCache extends CacheStrategy {
  constructor() {
    super('Redis Cache');
    this.client = null;
    this.connected = false;
  }

  async connect() {
    if (this.connected) return;

    this.client = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379
      }
    });

    this.client.on('error', (err) => console.error('Redis Client Error', err));
    
    await this.client.connect();
    this.connected = true;
  }

  async get(key) {
    if (!this.connected) await this.connect();

    try {
      const value = await this.client.get(key);
      
      if (value === null) {
        this.misses++;
        return null;
      }

      this.hits++;
      return JSON.parse(value);
    } catch (error) {
      console.error('Redis get error:', error);
      this.misses++;
      return null;
    }
  }

  async set(key, value, ttl = 300) {
    if (!this.connected) await this.connect();

    try {
      await this.client.setEx(key, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Redis set error:', error);
      return false;
    }
  }

  async delete(key) {
    if (!this.connected) await this.connect();

    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      console.error('Redis delete error:', error);
      return false;
    }
  }

  async clear() {
    if (!this.connected) await this.connect();

    try {
      await this.client.flushDb();
      return true;
    } catch (error) {
      console.error('Redis clear error:', error);
      return false;
    }
  }

  async disconnect() {
    if (this.connected && this.client) {
      await this.client.quit();
      this.connected = false;
    }
  }
}

module.exports = RedisCache;
