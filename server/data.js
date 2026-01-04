// Simulated database with expensive operations
class DataSource {
  constructor() {
    this.products = this.generateProducts(1000);
    this.queryCount = 0;
    this.totalQueryTime = 0;
  }

  generateProducts(count) {
    const products = [];
    const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports'];
    const brands = ['Brand A', 'Brand B', 'Brand C', 'Brand D', 'Brand E'];
    
    for (let i = 1; i <= count; i++) {
      products.push({
        id: i,
        name: `Product ${i}`,
        category: categories[Math.floor(Math.random() * categories.length)],
        brand: brands[Math.floor(Math.random() * brands.length)],
        price: Math.floor(Math.random() * 1000) + 10,
        stock: Math.floor(Math.random() * 100),
        rating: (Math.random() * 2 + 3).toFixed(1),
        description: `This is a detailed description for product ${i}. It contains various features and specifications.`
      });
    }
    return products;
  }

  // Simulate expensive database query (50-100ms)
  async getProductById(id) {
    const delay = 50 + Math.random() * 50; // 50-100ms
    await this.sleep(delay);
    
    this.queryCount++;
    this.totalQueryTime += delay;
    
    return this.products.find(p => p.id === parseInt(id));
  }

  // Simulate expensive search query (100-200ms)
  async searchProducts(query) {
    const delay = 100 + Math.random() * 100; // 100-200ms
    await this.sleep(delay);
    
    this.queryCount++;
    this.totalQueryTime += delay;
    
    const lowerQuery = query.toLowerCase();
    return this.products.filter(p => 
      p.name.toLowerCase().includes(lowerQuery) ||
      p.category.toLowerCase().includes(lowerQuery) ||
      p.brand.toLowerCase().includes(lowerQuery)
    );
  }

  // Simulate expensive calculation (100-200ms)
  async expensiveCalculation(n) {
    const delay = 100 + Math.random() * 100;
    await this.sleep(delay);
    
    this.queryCount++;
    this.totalQueryTime += delay;
    
    // Calculate Fibonacci (simulating complex computation)
    const fib = (num) => {
      if (num <= 1) return num;
      return fib(num - 1) + fib(num - 2);
    };
    
    return {
      input: n,
      fibonacci: fib(Math.min(n, 35)), // Cap to prevent too long computation
      timestamp: Date.now()
    };
  }

  // Get statistics
  async getStats() {
    const delay = 20 + Math.random() * 30; // 20-50ms
    await this.sleep(delay);
    
    return {
      totalProducts: this.products.length,
      totalQueries: this.queryCount,
      avgQueryTime: this.queryCount > 0 ? (this.totalQueryTime / this.queryCount).toFixed(2) : 0,
      timestamp: Date.now()
    };
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  resetStats() {
    this.queryCount = 0;
    this.totalQueryTime = 0;
  }
}

module.exports = new DataSource();
