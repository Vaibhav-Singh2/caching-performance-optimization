const CacheStrategy = require('../CacheStrategy');

// No cache - always fetch from source (baseline)
class NoCache extends CacheStrategy {
  constructor() {
    super('No Cache');
  }

  async get(key) {
    this.misses++;
    return null; // Always miss
  }

  async set(key, value, ttl) {
    // Do nothing
    return true;
  }

  async delete(key) {
    return true;
  }

  async clear() {
    return true;
  }
}

module.exports = NoCache;
