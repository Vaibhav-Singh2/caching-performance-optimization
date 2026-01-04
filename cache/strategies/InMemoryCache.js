const CacheStrategy = require('../CacheStrategy');

// In-memory cache with TTL and LRU eviction
class InMemoryCache extends CacheStrategy {
  constructor(maxSize = 1000) {
    super('In-Memory Cache');
    this.cache = new Map();
    this.maxSize = maxSize;
  }

  async get(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.misses++;
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      this.misses++;
      return null;
    }

    // Update access time for LRU
    entry.lastAccessed = Date.now();
    this.hits++;
    
    // Move to end (most recently used)
    this.cache.delete(key);
    this.cache.set(key, entry);
    
    return entry.value;
  }

  async set(key, value, ttl = 300) {
    // Evict if at max size
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evictLRU();
    }

    const entry = {
      value,
      expiresAt: Date.now() + (ttl * 1000),
      lastAccessed: Date.now()
    };

    this.cache.set(key, entry);
    return true;
  }

  async delete(key) {
    return this.cache.delete(key);
  }

  async clear() {
    this.cache.clear();
    return true;
  }

  evictLRU() {
    // Remove least recently used (first item in Map)
    const firstKey = this.cache.keys().next().value;
    if (firstKey) {
      this.cache.delete(firstKey);
    }
  }

  getStats() {
    const baseStats = super.getStats();
    return {
      ...baseStats,
      size: this.cache.size,
      maxSize: this.maxSize
    };
  }
}

module.exports = InMemoryCache;
