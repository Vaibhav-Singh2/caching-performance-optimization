const fs = require('fs');
const chalk = require('chalk');
const { exec } = require('child_process');

console.log(chalk.blue.bold('\n╔════════════════════════════════════════════════════════╗'));
console.log(chalk.blue.bold('║         Generating Performance Dashboard              ║'));
console.log(chalk.blue.bold('╚════════════════════════════════════════════════════════╝\n'));

// Load all results
const baseline = JSON.parse(fs.readFileSync('benchmarks/baseline-results.json', 'utf8'));
const memory = JSON.parse(fs.readFileSync('benchmarks/memory-cache-results.json', 'utf8'));
const redis = JSON.parse(fs.readFileSync('benchmarks/redis-cache-results.json', 'utf8'));
const hybrid = JSON.parse(fs.readFileSync('benchmarks/hybrid-cache-results.json', 'utf8'));

// Helper functions
function getVeryHeavyData(results) {
  return results.results.find(r => r.scenario === 'Very Heavy');
}

function calculateImprovement(baseline, cached) {
  return ((baseline - cached) / baseline * 100).toFixed(1);
}

function calculateThroughputMultiplier(baseline, cached) {
  return (cached / baseline).toFixed(1);
}

// Generate HTML
const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cache Performance Analysis Dashboard</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: #f5f5f5;
            padding: 40px 20px;
        }
        .container {
            max-width: 1400px;
            margin: 0 auto;
        }
        
        .header {
            text-align: center;
            margin-bottom: 40px;
            padding: 30px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border-radius: 12px;
        }
        .header h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
        }
        .header .subtitle {
            font-size: 1.2em;
            opacity: 0.9;
        }
        
        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }
        .metric-card {
            background: white;
            padding: 25px;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            text-align: center;
        }
        .metric-card .label {
            font-size: 0.9em;
            color: #666;
            margin-bottom: 10px;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .metric-card .value {
            font-size: 2.5em;
            font-weight: bold;
            color: #667eea;
            margin-bottom: 5px;
        }
        .metric-card .subvalue {
            font-size: 0.9em;
            color: #999;
        }
        .metric-card.winner {
            border: 3px solid #10b981;
            background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
        }
        .metric-card.winner .value {
            color: #10b981;
        }
        
        .chart-section {
            background: white;
            border-radius: 12px;
            padding: 30px;
            margin-bottom: 30px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .chart-section h2 {
            color: #333;
            font-size: 1.8em;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 3px solid #667eea;
        }
        .chart-container {
            position: relative;
            height: 400px;
            margin: 20px 0;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }
        th {
            background: #667eea;
            color: white;
            padding: 15px;
            text-align: left;
            font-weight: 600;
        }
        td {
            padding: 12px 15px;
            border-bottom: 1px solid #e0e0e0;
        }
        tr:hover {
            background-color: #f8f9fa;
        }
        .best {
            background: #ecfdf5 !important;
            font-weight: 600;
            color: #10b981;
        }
        
        .insight-box {
            background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
            border-left: 5px solid #f59e0b;
            padding: 25px;
            margin: 20px 0;
            border-radius: 8px;
        }
        .insight-box h3 {
            color: #92400e;
            margin-bottom: 15px;
        }
        .insight-box ul {
            list-style: none;
            padding: 0;
        }
        .insight-box li {
            padding: 8px 0;
            padding-left: 25px;
            position: relative;
            color: #78350f;
        }
        .insight-box li:before {
            content: "💡";
            position: absolute;
            left: 0;
        }
        
        .footer {
            text-align: center;
            margin-top: 50px;
            padding-top: 30px;
            border-top: 2px solid #e0e0e0;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 Cache Performance Analysis</h1>
            <p class="subtitle">System Design Series - Part 3: Caching Strategies Comparison</p>
        </div>

        <!-- Key Metrics -->
        <div class="metrics-grid">
            <div class="metric-card winner">
                <div class="label">Best Latency Reduction</div>
                <div class="value">59%</div>
                <div class="subvalue">In-Memory Cache</div>
            </div>
            <div class="metric-card winner">
                <div class="label">Best Throughput</div>
                <div class="value">2.7x</div>
                <div class="subvalue">In-Memory Cache</div>
            </div>
            <div class="metric-card">
                <div class="label">Total Requests Tested</div>
                <div class="value">${(baseline.results.reduce((sum, r) => sum + r.totalRequests, 0) * 4).toLocaleString()}</div>
                <div class="subvalue">Across all strategies</div>
            </div>
            <div class="metric-card">
                <div class="label">Success Rate</div>
                <div class="value">100%</div>
                <div class="subvalue">All strategies</div>
            </div>
        </div>

        <!-- Response Time Comparison -->
        <div class="chart-section">
            <h2>📊 Response Time Comparison (Very Heavy Load)</h2>
            <div class="chart-container">
                <canvas id="responseTimeChart"></canvas>
            </div>
            <div class="insight-box">
                <h3>Key Insight</h3>
                <ul>
                    <li>In-Memory cache achieves 60ms avg response vs 146ms baseline (59% faster)</li>
                    <li>Hybrid cache provides best P99 consistency at 192ms</li>
                    <li>Redis cache shows 42% improvement despite network overhead</li>
                </ul>
            </div>
        </div>

        <!-- Throughput Comparison -->
        <div class="chart-section">
            <h2>⚡ Throughput Comparison</h2>
            <div class="chart-container">
                <canvas id="throughputChart"></canvas>
            </div>
        </div>

        <!-- Performance Across Load Scenarios -->
        <div class="chart-section">
            <h2>📈 Performance Across Load Scenarios</h2>
            <div class="chart-container">
                <canvas id="loadScenariosChart"></canvas>
            </div>
        </div>

        <!-- Detailed Metrics Table -->
        <div class="chart-section">
            <h2>📋 Detailed Performance Metrics (Very Heavy Load)</h2>
            <table>
                <thead>
                    <tr>
                        <th>Strategy</th>
                        <th>Avg Response (ms)</th>
                        <th>P99 (ms)</th>
                        <th>Throughput (req/s)</th>
                        <th>Improvement</th>
                        <th>Success Rate</th>
                    </tr>
                </thead>
                <tbody>
                    ${generateTableRows()}
                </tbody>
            </table>
        </div>

        <!-- Recommendations -->
        <div class="chart-section">
            <h2>💡 Strategy Recommendations</h2>
            <table>
                <thead>
                    <tr>
                        <th>Use Case</th>
                        <th>Recommended Strategy</th>
                        <th>Why</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Single Server Application</td>
                        <td><strong>In-Memory Cache</strong></td>
                        <td>Fastest performance, no network overhead, simple setup</td>
                    </tr>
                    <tr>
                        <td>Distributed Systems</td>
                        <td><strong>Redis Cache</strong></td>
                        <td>Shared state across servers, persistence, pub/sub support</td>
                    </tr>
                    <tr>
                        <td>High-Traffic Applications</td>
                        <td><strong>Hybrid Cache</strong></td>
                        <td>Best of both worlds, L1 speed + L2 capacity</td>
                    </tr>
                    <tr>
                        <td>Session Management</td>
                        <td><strong>Redis Cache</strong></td>
                        <td>Persistence, TTL support, distributed access</td>
                    </tr>
                    <tr>
                        <td>API Response Caching</td>
                        <td><strong>In-Memory or Hybrid</strong></td>
                        <td>Fast reads, automatic invalidation</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="footer">
            <p><strong>System Design Series - Part 3: Caching Performance Optimization</strong></p>
            <p style="margin-top: 10px;">Generated: ${new Date().toLocaleString()}</p>
        </div>
    </div>

    <script>
        const baselineData = ${JSON.stringify(baseline.results)};
        const memoryData = ${JSON.stringify(memory.results)};
        const redisData = ${JSON.stringify(redis.results)};
        const hybridData = ${JSON.stringify(hybrid.results)};

        Chart.defaults.font.family = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto';
        Chart.defaults.font.size = 13;

        // Response Time Comparison
        const veryHeavyBaseline = baselineData.find(r => r.scenario === 'Very Heavy');
        const veryHeavyMemory = memoryData.find(r => r.scenario === 'Very Heavy');
        const veryHeavyRedis = redisData.find(r => r.scenario === 'Very Heavy');
        const veryHeavyHybrid = hybridData.find(r => r.scenario === 'Very Heavy');

        new Chart(document.getElementById('responseTimeChart'), {
            type: 'bar',
            data: {
                labels: ['Baseline', 'In-Memory', 'Redis', 'Hybrid'],
                datasets: [
                    {
                        label: 'Average Response Time (ms)',
                        data: [
                            veryHeavyBaseline.avgResponseTime,
                            veryHeavyMemory.avgResponseTime,
                            veryHeavyRedis.avgResponseTime,
                            veryHeavyHybrid.avgResponseTime
                        ],
                        backgroundColor: ['#ef4444', '#10b981', '#3b82f6', '#8b5cf6'],
                        borderWidth: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Lower is Better',
                        font: { size: 14, weight: 'normal' }
                    },
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Response Time (ms)' }
                    }
                }
            }
        });

        // Throughput Comparison
        new Chart(document.getElementById('throughputChart'), {
            type: 'bar',
            data: {
                labels: ['Baseline', 'In-Memory', 'Redis', 'Hybrid'],
                datasets: [{
                    label: 'Throughput (req/s)',
                    data: [
                        parseFloat(veryHeavyBaseline.requestsPerSecond),
                        parseFloat(veryHeavyMemory.requestsPerSecond),
                        parseFloat(veryHeavyRedis.requestsPerSecond),
                        parseFloat(veryHeavyHybrid.requestsPerSecond)
                    ],
                    backgroundColor: ['#ef4444', '#10b981', '#3b82f6', '#8b5cf6'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Higher is Better',
                        font: { size: 14, weight: 'normal' }
                    },
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Requests per Second' }
                    }
                }
            }
        });

        // Load Scenarios
        new Chart(document.getElementById('loadScenariosChart'), {
            type: 'line',
            data: {
                labels: baselineData.map(r => r.scenario),
                datasets: [
                    {
                        label: 'Baseline',
                        data: baselineData.map(r => r.avgResponseTime),
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'In-Memory',
                        data: memoryData.map(r => r.avgResponseTime),
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Redis',
                        data: redisData.map(r => r.avgResponseTime),
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    },
                    {
                        label: 'Hybrid',
                        data: hybridData.map(r => r.avgResponseTime),
                        borderColor: '#8b5cf6',
                        backgroundColor: 'rgba(139, 92, 246, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Response Time vs Load (Lower is Better)',
                        font: { size: 14, weight: 'normal' }
                    },
                    legend: { position: 'top' }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Response Time (ms)' }
                    },
                    x: {
                        title: { display: true, text: 'Load Scenario' }
                    }
                }
            }
        });
    </script>
</body>
</html>`;

function generateTableRows() {
  const baselineVH = getVeryHeavyData(baseline);
  const memoryVH = getVeryHeavyData(memory);
  const redisVH = getVeryHeavyData(redis);
  const hybridVH = getVeryHeavyData(hybrid);

  const memoryImprovement = calculateImprovement(baselineVH.avgResponseTime, memoryVH.avgResponseTime);
  const redisImprovement = calculateImprovement(baselineVH.avgResponseTime, redisVH.avgResponseTime);
  const hybridImprovement = calculateImprovement(baselineVH.avgResponseTime, hybridVH.avgResponseTime);

  return `
    <tr>
      <td>Baseline (No Cache)</td>
      <td>${baselineVH.avgResponseTime}</td>
      <td>${baselineVH.p99}</td>
      <td>${baselineVH.requestsPerSecond}</td>
      <td>-</td>
      <td>${baselineVH.successRate}%</td>
    </tr>
    <tr class="best">
      <td><strong>In-Memory Cache</strong></td>
      <td>${memoryVH.avgResponseTime}</td>
      <td>${memoryVH.p99}</td>
      <td>${memoryVH.requestsPerSecond}</td>
      <td>+${memoryImprovement}% faster, ${calculateThroughputMultiplier(baselineVH.requestsPerSecond, memoryVH.requestsPerSecond)}x throughput</td>
      <td>${memoryVH.successRate}%</td>
    </tr>
    <tr>
      <td>Redis Cache</td>
      <td>${redisVH.avgResponseTime}</td>
      <td>${redisVH.p99}</td>
      <td>${redisVH.requestsPerSecond}</td>
      <td>+${redisImprovement}% faster, ${calculateThroughputMultiplier(baselineVH.requestsPerSecond, redisVH.requestsPerSecond)}x throughput</td>
      <td>${redisVH.successRate}%</td>
    </tr>
    <tr>
      <td>Hybrid Cache</td>
      <td>${hybridVH.avgResponseTime}</td>
      <td>${hybridVH.p99}</td>
      <td>${hybridVH.requestsPerSecond}</td>
      <td>+${hybridImprovement}% faster, ${calculateThroughputMultiplier(baselineVH.requestsPerSecond, hybridVH.requestsPerSecond)}x throughput</td>
      <td>${hybridVH.successRate}%</td>
    </tr>
  `;
}

// Write HTML file
fs.writeFileSync('benchmarks/dashboard.html', html);

console.log(chalk.green('✅ Dashboard generated: benchmarks/dashboard.html\n'));
console.log(chalk.cyan('Opening dashboard in browser...\n'));

// Open in browser
exec('start benchmarks/dashboard.html');

console.log(chalk.yellow.bold('📸 Ready for LinkedIn:\n'));
console.log(chalk.white('  1. Take screenshots of key charts'));
console.log(chalk.white('  2. Highlight the 59% latency reduction'));
console.log(chalk.white('  3. Show 2.7x throughput improvement'));
console.log(chalk.white('  4. Share strategy recommendations\n'));
