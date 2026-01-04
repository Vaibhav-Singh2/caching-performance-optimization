const CacheStrategy = require('../CacheStrategy');
const InMemoryCache = require('./InMemoryCache');
const RedisCache = require('./RedisCache');

// Two-level cache: L1 (memory) + L2 (Redis)
class TwoLevelCache extends CacheStrategy {
  constructor(l1MaxSize = 100) {
    super('Two-Level Cache');
    this.l1 = new InMemoryCache(l1MaxSize); // Small, fast
    this.l2 = new RedisCache(); // Large, slower
    this.l1Hits = 0;
    this.l2Hits = 0;
  }

  async connect() {
    await this.l2.connect();
  }

  async get(key) {
    // Try L1 first (in-memory)
    let value = await this.l1.get(key);
    if (value !== null) {
      this.l1Hits++;
      this.hits++;
      return value;
    }

    // Try L2 (Redis)
    value = await this.l2.get(key);
    if (value !== null) {
      this.l2Hits++;
      this.hits++;
      
      // Promote to L1
      await this.l1.set(key, value, 60); // Shorter TTL for L1
      return value;
    }

    this.misses++;
    return null;
  }

  async set(key, value, ttl = 300) {
    // Set in both levels
    await this.l1.set(key, value, Math.min(ttl, 60)); // L1: max 60s
    await this.l2.set(key, value, ttl); // L2: full TTL
    return true;
  }

  async delete(key) {
    await this.l1.delete(key);
    await this.l2.delete(key);
    return true;
  }

  async clear() {
    await this.l1.clear();
    await this.l2.clear();
    return true;
  }

  getStats() {
    const baseStats = super.getStats();
    return {
      ...baseStats,
      l1Hits: this.l1Hits,
      l2Hits: this.l2Hits,
      l1HitRate: this.hits > 0 ? ((this.l1Hits / this.hits) * 100).toFixed(2) : 0,
      l2HitRate: this.hits > 0 ? ((this.l2Hits / this.hits) * 100).toFixed(2) : 0
    };
  }

  async disconnect() {
    await this.l2.disconnect();
  }
}

module.exports = TwoLevelCache;
