const fs = require('fs');
const chalk = require('chalk');

console.log(chalk.blue.bold('\n╔════════════════════════════════════════════════════════╗'));
console.log(chalk.blue.bold('║         Cache Strategy Comparison Analysis            ║'));
console.log(chalk.blue.bold('╚════════════════════════════════════════════════════════╝\n'));

// Load all results
const baseline = JSON.parse(fs.readFileSync('benchmarks/baseline-results.json', 'utf8'));
const memory = JSON.parse(fs.readFileSync('benchmarks/memory-cache-results.json', 'utf8'));
const redis = JSON.parse(fs.readFileSync('benchmarks/redis-cache-results.json', 'utf8'));
const hybrid = JSON.parse(fs.readFileSync('benchmarks/hybrid-cache-results.json', 'utf8'));

// Compare strategies
function compareStrategies() {
  console.log(chalk.yellow('📊 Performance Comparison (Very Heavy Load):\n'));
  
  const scenarios = ['Very Heavy'];
  
  scenarios.forEach(scenarioName => {
    const baselineData = baseline.results.find(r => r.scenario === scenarioName);
    const memoryData = memory.results.find(r => r.scenario === scenarioName);
    const redisData = redis.results.find(r => r.scenario === scenarioName);
    const hybridData = hybrid.results.find(r => r.scenario === scenarioName);
    
    console.log(chalk.cyan(`\n${scenarioName} Load:`));
    console.log('┌─────────────────┬──────────┬──────────┬──────────┬──────────┐');
    console.log('│ Metric          │ Baseline │ Memory   │ Redis    │ Hybrid   │');
    console.log('├─────────────────┼──────────┼──────────┼──────────┼──────────┤');
    console.log(`│ Avg Response    │ ${baselineData.avgResponseTime.toString().padEnd(8)} │ ${memoryData.avgResponseTime.toString().padEnd(8)} │ ${redisData.avgResponseTime.toString().padEnd(8)} │ ${hybridData.avgResponseTime.toString().padEnd(8)} │`);
    console.log(`│ P99 Latency     │ ${baselineData.p99.toString().padEnd(8)} │ ${memoryData.p99.toString().padEnd(8)} │ ${redisData.p99.toString().padEnd(8)} │ ${hybridData.p99.toString().padEnd(8)} │`);
    console.log(`│ Throughput      │ ${baselineData.requestsPerSecond.toString().padEnd(8)} │ ${memoryData.requestsPerSecond.toString().padEnd(8)} │ ${redisData.requestsPerSecond.toString().padEnd(8)} │ ${hybridData.requestsPerSecond.toString().padEnd(8)} │`);
    console.log('└─────────────────┴──────────┴──────────┴──────────┴──────────┘');
    
    // Calculate improvements
    console.log(chalk.green('\n✨ Improvements vs Baseline:'));
    
    const memoryImprovement = ((baselineData.avgResponseTime - memoryData.avgResponseTime) / baselineData.avgResponseTime * 100).toFixed(1);
    const redisImprovement = ((baselineData.avgResponseTime - redisData.avgResponseTime) / baselineData.avgResponseTime * 100).toFixed(1);
    const hybridImprovement = ((baselineData.avgResponseTime - hybridData.avgResponseTime) / baselineData.avgResponseTime * 100).toFixed(1);
    
    console.log(`  Memory Cache:  ${memoryImprovement}% faster, ${(memoryData.requestsPerSecond / baselineData.requestsPerSecond).toFixed(1)}x throughput`);
    console.log(`  Redis Cache:   ${redisImprovement}% faster, ${(redisData.requestsPerSecond / baselineData.requestsPerSecond).toFixed(1)}x throughput`);
    console.log(`  Hybrid Cache:  ${hybridImprovement}% faster, ${(hybridData.requestsPerSecond / baselineData.requestsPerSecond).toFixed(1)}x throughput`);
  });
}

compareStrategies();

console.log(chalk.green('\n✅ Comparison complete!\n'));
