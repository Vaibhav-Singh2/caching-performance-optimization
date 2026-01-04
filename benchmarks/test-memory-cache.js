const axios = require('axios');
const chalk = require('chalk');

// Test configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const SCENARIOS = [
  { name: 'Light', requests: 100, concurrent: 10 },
  { name: 'Medium', requests: 500, concurrent: 25 },
  { name: 'Heavy', requests: 2000, concurrent: 50 },
  { name: 'Very Heavy', requests: 5000, concurrent: 100 }
];

// Test endpoints
const ENDPOINTS = [
  { path: '/api/products/1', weight: 0.4 },      // 40% - popular product
  { path: '/api/products/50', weight: 0.2 },     // 20% - medium popular
  { path: '/api/search?q=electronics', weight: 0.2 }, // 20% - search
  { path: '/api/calculate/25', weight: 0.15 },   // 15% - calculation
  { path: '/api/stats', weight: 0.05 }           // 5% - stats
];

async function makeRequest(url) {
  const start = Date.now();
  try {
    await axios.get(url, { timeout: 10000 });
    return { success: true, time: Date.now() - start };
  } catch (error) {
    return { success: false, time: Date.now() - start, error: error.message };
  }
}

function selectEndpoint() {
  const rand = Math.random();
  let cumulative = 0;
  
  for (const endpoint of ENDPOINTS) {
    cumulative += endpoint.weight;
    if (rand <= cumulative) {
      return endpoint.path;
    }
  }
  
  return ENDPOINTS[0].path;
}

async function runConcurrentRequests(count, concurrent) {
  const results = [];
  const batches = Math.ceil(count / concurrent);
  
  for (let batch = 0; batch < batches; batch++) {
    const batchSize = Math.min(concurrent, count - (batch * concurrent));
    const promises = [];
    
    for (let i = 0; i < batchSize; i++) {
      const endpoint = selectEndpoint();
      const url = `${BASE_URL}${endpoint}`;
      promises.push(makeRequest(url));
    }
    
    const batchResults = await Promise.all(promises);
    results.push(...batchResults);
    
    // Progress indicator
    const progress = Math.round(((batch + 1) / batches) * 100);
    process.stdout.write(`\r  Progress: ${progress}%`);
  }
  
  console.log(''); // New line after progress
  return results;
}

function calculateStats(results) {
  const times = results.filter(r => r.success).map(r => r.time).sort((a, b) => a - b);
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  if (times.length === 0) {
    return null;
  }
  
  const sum = times.reduce((a, b) => a + b, 0);
  const avg = sum / times.length;
  const p50 = times[Math.floor(times.length * 0.5)];
  const p95 = times[Math.floor(times.length * 0.95)];
  const p99 = times[Math.floor(times.length * 0.99)];
  
  // Standard deviation
  const variance = times.reduce((sum, time) => sum + Math.pow(time - avg, 2), 0) / times.length;
  const stdDev = Math.sqrt(variance);
  
  return {
    totalRequests: results.length,
    successful,
    failed,
    avgResponseTime: Math.round(avg),
    minResponseTime: Math.min(...times),
    maxResponseTime: Math.max(...times),
    p50: Math.round(p50),
    p95: Math.round(p95),
    p99: Math.round(p99),
    stdDev: Math.round(stdDev),
    successRate: ((successful / results.length) * 100).toFixed(2)
  };
}

async function testScenario(scenario) {
  console.log(chalk.blue(`\n  Testing ${scenario.name} Load (${scenario.requests} requests, ${scenario.concurrent} concurrent)`));
  
  const startTime = Date.now();
  const results = await runConcurrentRequests(scenario.requests, scenario.concurrent);
  const totalTime = Date.now() - startTime;
  
  const stats = calculateStats(results);
  
  if (!stats) {
    console.log(chalk.red('  ❌ All requests failed'));
    return null;
  }
  
  stats.totalTime = totalTime;
  stats.requestsPerSecond = (stats.successful / (totalTime / 1000)).toFixed(2);
  
  console.log(chalk.green(`    ✓ Avg: ${stats.avgResponseTime}ms | P95: ${stats.p95}ms | P99: ${stats.p99}ms`));
  console.log(chalk.cyan(`    Throughput: ${stats.requestsPerSecond} req/s | Success: ${stats.successRate}%`));
  
  return {
    scenario: scenario.name,
    ...stats
  };
}

async function runAllTests() {
  console.log(chalk.blue.bold('\n╔════════════════════════════════════════════════════════╗'));
  console.log(chalk.blue.bold('║          In-Memory Cache Performance Tests        ║'));
  console.log(chalk.blue.bold('╚════════════════════════════════════════════════════════╝\n'));
  
  // Wait for server to be ready
  console.log('Waiting for server...');
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      await axios.get(`${BASE_URL}/health`, { timeout: 2000 });
      ready = true;
      break;
    } catch (error) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  if (!ready) {
    console.log(chalk.red('❌ Server not ready'));
    process.exit(1);
  }
  
  console.log(chalk.green('✓ Server ready\n'));
  
  // Clear cache before starting
  try {
    await axios.post(`${BASE_URL}/api/cache/clear`);
  } catch (error) {
    // Ignore if endpoint doesn't exist
  }
  
  const results = [];
  
  for (const scenario of SCENARIOS) {
    const result = await testScenario(scenario);
    if (result) {
      results.push(result);
    }
  }
  
  // Get final cache stats
  try {
    const statsResponse = await axios.get(`${BASE_URL}/api/stats`);
    const cacheStats = statsResponse.data.cache;
    
    console.log(chalk.yellow('\n📊 Cache Statistics:'));
    console.log(`  Strategy: ${cacheStats.strategy}`);
    console.log(`  Hits: ${cacheStats.hits}`);
    console.log(`  Misses: ${cacheStats.misses}`);
    console.log(`  Hit Rate: ${cacheStats.hitRate}%`);
  } catch (error) {
    // Ignore
  }
  
  // Save results
  const output = {
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    scenarios: SCENARIOS,
    results
  };
  
  const fs = require('fs');
  fs.writeFileSync('benchmarks/memory-cache-results.json', JSON.stringify(output, null, 2));
  
  console.log(chalk.green('\n✅ Baseline tests complete!'));
  console.log(chalk.cyan(`   Results saved to: benchmarks/memory-cache-results.json\n`));
}

runAllTests().catch(error => {
  console.error(chalk.red('Error:'), error.message);
  process.exit(1);
});
