# Run All Cache Performance Tests

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Cache Performance Testing Suite" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "This will test all cache strategies:" -ForegroundColor Yellow
Write-Host "  1. No Cache (Baseline)" -ForegroundColor White
Write-Host "  2. In-Memory Cache" -ForegroundColor White
Write-Host "  3. Redis Cache" -ForegroundColor White
Write-Host "  4. Hybrid Cache (Memory + Redis)" -ForegroundColor White
Write-Host ""
Write-Host "Estimated time: 10-15 minutes" -ForegroundColor Yellow
Write-Host ""

$response = Read-Host "Continue? (Y/n)"
if ($response -eq 'n' -or $response -eq 'N') {
    Write-Host "Tests cancelled." -ForegroundColor Yellow
    exit 0
}

# Start Docker containers
Write-Host ""
Write-Host "Starting Docker containers..." -ForegroundColor Yellow
docker-compose up -d --build

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "❌ Failed to start containers!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Waiting for services to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

# Test 1: Baseline (No Cache)
Write-Host ""
Write-Host "========================================" -ForegroundColor Blue
Write-Host "  Test 1: Baseline (No Cache)" -ForegroundColor Blue
Write-Host "========================================" -ForegroundColor Blue
Write-Host ""
npm run test-baseline

# Test 2: In-Memory Cache
Write-Host ""
Write-Host "========================================" -ForegroundColor Blue
Write-Host "  Test 2: In-Memory Cache" -ForegroundColor Blue
Write-Host "========================================" -ForegroundColor Blue
Write-Host ""
npm run test-memory

# Test 3: Redis Cache
Write-Host ""
Write-Host "========================================" -ForegroundColor Blue
Write-Host "  Test 3: Redis Cache" -ForegroundColor Blue
Write-Host "========================================" -ForegroundColor Blue
Write-Host ""
npm run test-redis

# Test 4: Hybrid Cache
Write-Host ""
Write-Host "========================================" -ForegroundColor Blue
Write-Host "  Test 4: Hybrid Cache" -ForegroundColor Blue
Write-Host "========================================" -ForegroundColor Blue
Write-Host ""
npm run test-hybrid

# Compare results
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Comparing Results" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
npm run compare

# Stop containers
Write-Host ""
Write-Host "Stopping Docker containers..." -ForegroundColor Yellow
docker-compose down

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  All Tests Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Write-Host "Results saved to:" -ForegroundColor Cyan
Write-Host "  - benchmarks/baseline-results.json" -ForegroundColor White
Write-Host "  - benchmarks/memory-cache-results.json" -ForegroundColor White
Write-Host "  - benchmarks/redis-cache-results.json" -ForegroundColor White
Write-Host "  - benchmarks/hybrid-cache-results.json" -ForegroundColor White
Write-Host ""

Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  npm run dashboard  # Generate visualization" -ForegroundColor White
Write-Host ""
