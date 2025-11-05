# Opinion Trade SDK - Refactored

A clean, modular, and production-ready SDK for interacting with the Opinion Trade prediction market platform on BSC (Binance Smart Chain).

## 🎯 Key Improvements

- ✅ **Modular Architecture** - Clean separation of concerns with modules, services, and utilities
- ✅ **Type Safety** - Comprehensive JSDoc type annotations throughout
- ✅ **Error Handling** - Custom error classes for better error management
- ✅ **Validation** - Input validation for all public methods
- ✅ **Logging** - Configurable log levels (NONE, ERROR, WARN, INFO, DEBUG)
- ✅ **Caching** - Built-in topic information caching with TTL
- ✅ **Testing Ready** - Dependency injection makes unit testing easy
- ✅ **Backward Compatible** - Maintains API compatibility with original SDK

## 📦 Architecture

```
src/sdk-refactored/
├── index.js                      # Main entry point
├── client/
│   ├── OpinionTradeClient.js     # Main SDK client
│   ├── HttpClient.js              # HTTP request handler
│   └── Config.js                  # Configuration manager
├── modules/
│   ├── OrderModule.js             # Order operations (create, query, cancel)
│   ├── TopicModule.js             # Topic information (with caching)
│   ├── TradeModule.js             # Trade history and P/L calculations
│   └── OrderBookModule.js         # Order book depth data
├── services/
│   ├── SignerService.js           # EIP-712 signing
│   ├── OrderBuilderService.js     # Order parameter construction
│   └── CacheService.js            # File-based caching
├── utils/
│   ├── calculations.js            # Amount/price calculations
│   ├── formatters.js              # Data formatting utilities
│   ├── validators.js              # Input validation
│   ├── errors.js                  # Custom error classes
│   └── logger.js                  # Logging utility
└── constants/
    └── index.js                   # Constants and enums
```

## 🚀 Quick Start

### Installation

```javascript
const { OpinionTradeClient } = require('./src/sdk-refactored');
```

### Basic Usage

```javascript
// Initialize the SDK
const client = new OpinionTradeClient({
  privateKey: process.env.PRIVATE_KEY,
  makerAddress: process.env.MAKER_ADDRESS,
  authorizationToken: process.env.AUTHORIZATION_TOKEN,
  logLevel: 3, // INFO level
});

// Get topic information
const topicInfo = await client.getTopicInfo(789);
console.log('Topic:', topicInfo.title);

// Place a buy order
const response = await client.buyByTopic({
  topicId: '789',
  position: 'YES',
  limitPrice: '55.0',
  shares: '10',
});

// Get open orders
const openOrders = await client.getOpenOrders({ topicId: 789 });

// Calculate profit/loss
const profitLoss = await client.getProfitLoss({ topicId: 789 });
console.log('P/L:', profitLoss.profitLoss, 'USDT');
```

## 📖 API Reference

### Client Initialization

```javascript
const client = new OpinionTradeClient({
  // Required
  privateKey: string,           // Private key of signer
  makerAddress: string,          // Gnosis Safe address

  // Optional
  authorizationToken: string,    // JWT token from Opinion Trade
  collateralTokenAddr: string,   // Default: USDT on BSC
  chainId: number,               // Default: 56 (BSC)
  apiBaseUrl: string,            // Default: Opinion Trade API
  timeout: number,               // Request timeout (default: 30000ms)
  logLevel: number,              // 0-4 (default: 3/INFO)
  httpsProxy: string,            // HTTP/HTTPS proxy URL
});
```

### Log Levels

```javascript
const { LogLevel } = require('./src/sdk-refactored');

// LogLevel.NONE  = 0  // No logging
// LogLevel.ERROR = 1  // Errors only
// LogLevel.WARN  = 2  // Warnings and errors
// LogLevel.INFO  = 3  // Info, warnings, and errors (default)
// LogLevel.DEBUG = 4  // Everything including debug info
```

### Order Operations

#### Create Order by Topic (Recommended)

```javascript
// Buy
await client.buyByTopic({
  topicId: '789',
  position: 'YES',      // or 'NO'
  limitPrice: '55.0',   // 0-100
  shares: '10',
});

// Sell
await client.sellByTopic({
  topicId: '789',
  position: 'YES',
  limitPrice: '60.0',
  shares: '10',
});
```

#### Create Order with Token ID

```javascript
await client.buy({
  topicId: '789',
  tokenId: '123456',    // Must provide token ID
  limitPrice: '55.0',
  shares: '10',
});
```

#### Query Orders

```javascript
// Get open orders
const openOrders = await client.getOpenOrders({
  topicId: 789,         // Optional: filter by topic
  page: 1,
  limit: 10,
});

// Get closed orders
const closedOrders = await client.getClosedOrders({
  topicId: 789,
  page: 1,
  limit: 10,
});
```

#### Cancel Order

```javascript
await client.cancelOrder({
  transNo: 'ORDER_ID',
});
```

### Topic Operations

```javascript
// Get topic info (with caching)
const topicInfo = await client.getTopicInfo(789);

// Force refresh from API
const freshInfo = await client.getTopicInfo(789, true);

// Clear cache
await client.clearTopicCache(789);      // Clear specific topic
await client.clearTopicCache();         // Clear all topics

// List cached topics
const cached = await client.listCachedTopics();
```

### Trade History & Profit/Loss

```javascript
// Get all trades
const trades = await client.getAllTrades({ topicId: 789 });

// Calculate P/L
const profitLoss = await client.getProfitLoss({ topicId: 789 });
console.log({
  totalInflow: profitLoss.totalInflow,     // Cost
  totalOutflow: profitLoss.totalOutflow,   // Revenue
  totalFees: profitLoss.totalFees,
  profitLoss: profitLoss.profitLoss,       // Net P/L
});

// Query trades with pagination
const tradesPage = await client.queryTrades({
  walletAddress: '0x...',
  topicId: 789,
  page: 1,
  limit: 10,
});
```

### Order Book

```javascript
// Access order book module
const yesBook = await client.orderBooks.getOrderBook(789, 'YES');
const noBook = await client.orderBooks.getOrderBook(789, 'NO');

// Get both books
const books = await client.orderBooks.getBothOrderBooks(789);

// Get best prices
const bestBid = await client.orderBooks.getBestBid(789, 'YES');
const bestAsk = await client.orderBooks.getBestAsk(789, 'YES');
const spread = await client.orderBooks.getSpread(789, 'YES');
```

### Advanced Usage - Direct Module Access

```javascript
// Access modules directly for advanced use cases
await client.orders.createLimitOrder({ ... });
await client.topics.getTopicInfo(789);
await client.trades.getTradeSummary({ topicId: 789 });
await client.orderBooks.getMidPrice(789, 'YES');
```

## 🛠️ Error Handling

```javascript
const {
  OpinionTradeError,
  ConfigurationError,
  ValidationError,
  NetworkError,
  ApiError,
  SigningError,
  OrderError,
} = require('./src/sdk-refactored');

try {
  await client.buyByTopic({ ... });
} catch (error) {
  if (error instanceof ValidationError) {
    console.error('Invalid parameters:', error.message);
  } else if (error instanceof NetworkError) {
    console.error('Network error:', error.message);
  } else if (error instanceof ApiError) {
    console.error('API error:', error.errno, error.errmsg);
  }
}
```

## 🔧 Configuration

### Environment Variables

```bash
# Required
PRIVATE_KEY=0x...
MAKER_ADDRESS=0x...
AUTHORIZATION_TOKEN=Bearer ...

# Optional
HTTPS_PROXY=http://127.0.0.1:7890
```

### Proxy Support

```javascript
// Option 1: Via environment variable
process.env.HTTPS_PROXY = 'http://127.0.0.1:7890';

// Option 2: Via constructor
const client = new OpinionTradeClient({
  privateKey: '...',
  makerAddress: '...',
  httpsProxy: 'http://127.0.0.1:7890',
});
```

## 📊 Constants & Enums

```javascript
const {
  Side,          // { BUY: 0, SELL: 1 }
  VolumeType,    // { SHARES: 'Shares', AMOUNT: 'Amount' }
  OrderStatus,   // { OPEN: 1, FILLED: 2, CANCELLED: 3, FAILED: 6 }
  TradeType,     // { SPLIT: 'Split', BUY: 'Buy', SELL: 'Sell', MERGE: 'Merge' }
  LogLevel,      // { NONE: 0, ERROR: 1, WARN: 2, INFO: 3, DEBUG: 4 }
} = require('./src/sdk-refactored');
```

## 🧪 Testing

The refactored SDK is designed with testability in mind:

```javascript
// Example: Mock HttpClient for testing
class MockHttpClient {
  async get(url) { return { result: { data: {...} } }; }
  async post(url, data) { return { result: { success: true } }; }
}

// Inject mock for testing
const client = new OpinionTradeClient({ ... });
client.httpClient = new MockHttpClient();
```

## 🔄 Migration from Original SDK

The refactored SDK maintains API compatibility:

```javascript
// Original SDK
const OpinionTradeSDK = require('./src/sdk/OpinionTradeSDK');
const sdk = new OpinionTradeSDK({ ... });

// Refactored SDK (same API)
const { OpinionTradeClient } = require('./src/sdk-refactored');
const client = new OpinionTradeClient({ ... });

// All methods work the same way
await client.buyByTopic({ ... });
await client.getTopicInfo(789);
await client.getProfitLoss({ topicId: 789 });
```

## 📝 License

Same as the parent project.

## 🤝 Contributing

This is a refactored version of the original SDK with improved architecture, better error handling, and enhanced maintainability.
