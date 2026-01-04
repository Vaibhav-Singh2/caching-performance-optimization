// Base cache strategy interface
class CacheStrategy {
  constructor(name) {
    this.name = name;
    this.hits = 0;
    this.misses = 0;
  }

  async get(key) {
    throw new Error('get() must be implemented');
  }

  async set(key, value, ttl = 300) {
    throw new Error('set() must be implemented');
  }

  async delete(key) {
    throw new Error('delete() must be implemented');
  }

  async clear() {
    throw new Error('clear() must be implemented');
  }

  getStats() {
    const total = this.hits + this.misses;
    return {
      strategy: this.name,
      hits: this.hits,
      misses: this.misses,
      total,
      hitRate: total > 0 ? ((this.hits / total) * 100).toFixed(2) : 0
    };
  }

  resetStats() {
    this.hits = 0;
    this.misses = 0;
  }
}

module.exports = CacheStrategy;
