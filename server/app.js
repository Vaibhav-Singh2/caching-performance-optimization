const express = require('express');
const dataSource = require('./data');

// Cache strategy selection via environment variable
const CACHE_STRATEGY = process.env.CACHE_STRATEGY || 'none';
let cacheStrategy;

// Initialize cache based on strategy
switch (CACHE_STRATEGY) {
  case 'memory':
    const InMemoryCache = require('../cache/strategies/InMemoryCache');
    cacheStrategy = new InMemoryCache();
    break;
  case 'redis':
    const RedisCache = require('../cache/strategies/RedisCache');
    cacheStrategy = new RedisCache();
    break;
  case 'hybrid':
    const TwoLevelCache = require('../cache/strategies/TwoLevelCache');
    cacheStrategy = new TwoLevelCache();
    break;
  default:
    const NoCache = require('../cache/strategies/NoCache');
    cacheStrategy = new NoCache();
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Middleware to log requests
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Helper function to get from cache or source
async function getOrFetch(key, fetchFn, ttl = 300) {
  // Try cache first
  let value = await cacheStrategy.get(key);
  
  if (value !== null) {
    return { data: value, cached: true };
  }

  // Cache miss - fetch from source
  value = await fetchFn();
  
  // Store in cache
  if (value !== null && value !== undefined) {
    await cacheStrategy.set(key, value, ttl);
  }

  return { data: value, cached: false };
}

// Routes

// Get product by ID
app.get('/api/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `product:${id}`;

    const result = await getOrFetch(
      cacheKey,
      () => dataSource.getProductById(id),
      300 // 5 minutes TTL
    );

    if (!result.data) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({
      ...result.data,
      _meta: {
        cached: result.cached,
        strategy: cacheStrategy.name
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Search products
app.get('/api/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ error: 'Query parameter required' });
    }

    const cacheKey = `search:${q.toLowerCase()}`;

    const result = await getOrFetch(
      cacheKey,
      () => dataSource.searchProducts(q),
      180 // 3 minutes TTL
    );

    res.json({
      query: q,
      results: result.data,
      count: result.data.length,
      _meta: {
        cached: result.cached,
        strategy: cacheStrategy.name
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Expensive calculation
app.get('/api/calculate/:n', async (req, res) => {
  try {
    const { n } = req.params;
    const num = parseInt(n);

    if (isNaN(num) || num < 0 || num > 40) {
      return res.status(400).json({ error: 'Number must be between 0 and 40' });
    }

    const cacheKey = `calc:${num}`;

    const result = await getOrFetch(
      cacheKey,
      () => dataSource.expensiveCalculation(num),
      600 // 10 minutes TTL
    );

    res.json({
      ...result.data,
      _meta: {
        cached: result.cached,
        strategy: cacheStrategy.name
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get statistics (short TTL)
app.get('/api/stats', async (req, res) => {
  try {
    const cacheKey = 'stats:current';

    const result = await getOrFetch(
      cacheKey,
      () => dataSource.getStats(),
      10 // 10 seconds TTL
    );

    const cacheStats = cacheStrategy.getStats();

    res.json({
      dataSource: result.data,
      cache: cacheStats,
      _meta: {
        cached: result.cached,
        strategy: cacheStrategy.name
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clear cache
app.post('/api/cache/clear', async (req, res) => {
  try {
    await cacheStrategy.clear();
    cacheStrategy.resetStats();
    dataSource.resetStats();
    
    res.json({ 
      message: 'Cache cleared successfully',
      strategy: cacheStrategy.name
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    strategy: cacheStrategy.name,
    timestamp: Date.now()
  });
});

// Start server
async function start() {
  try {
    // Connect cache if needed (Redis, Hybrid)
    if (cacheStrategy.connect) {
      await cacheStrategy.connect();
      console.log(`✓ Connected to cache: ${cacheStrategy.name}`);
    }

    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on port ${PORT}`);
      console.log(`📦 Cache Strategy: ${cacheStrategy.name}`);
      console.log(`\nEndpoints:`);
      console.log(`  GET  /api/products/:id`);
      console.log(`  GET  /api/search?q=:query`);
      console.log(`  GET  /api/calculate/:n`);
      console.log(`  GET  /api/stats`);
      console.log(`  POST /api/cache/clear`);
      console.log(`  GET  /health\n`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  if (cacheStrategy.disconnect) {
    await cacheStrategy.disconnect();
  }
  process.exit(0);
});

start();

module.exports = app;
