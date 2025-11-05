/**
 * Order Book Module
 * @module modules/OrderBookModule
 */

const { API_ENDPOINTS } = require('../constants');
const { ApiError } = require('../utils/errors');
const Logger = require('../utils/logger');

/**
 * Order Book Module for fetching order book depth data
 */
class OrderBookModule {
  /**
   * Create order book module instance
   * @param {HttpClient} httpClient - HTTP client instance
   * @param {Config} config - Configuration instance
   * @param {TopicModule} topicModule - Topic module instance
   */
  constructor(httpClient, config, topicModule) {
    this.httpClient = httpClient;
    this.config = config;
    this.topicModule = topicModule;
    this.logger = new Logger(config.getLogLevel(), '[OrderBookModule]');
  }

  /**
   * Get order book for a specific token type
   * @param {string|number} topicId - Topic ID
   * @param {string} type - Token type ('YES' or 'NO')
   * @returns {Promise<object>} Order book data
   */
  async getOrderBook(topicId, type) {
    try {
      // Get order book configuration from topic
      const orderBookConfig = await this.topicModule.getOrderBookConfig(topicId);

      const symbolType = type === 'YES' ? '0' : '1';
      const symbol = orderBookConfig.tokens[type];

      if (!symbol) {
        throw new ApiError(`Token ID not found for ${type} in topic ${topicId}`);
      }

      // Build URL
      const baseUrl = this.config.getApiBaseUrl();
      const url = `${baseUrl}${API_ENDPOINTS.ORDER_BOOK}?symbol_types=${symbolType}&question_id=${orderBookConfig.questionId}&symbol=${symbol}&chainId=${orderBookConfig.chainId}`;

      this.logger.debug(`Fetching ${type} order book for topic ${topicId}`);

      // Fetch order book data
      const data = await this.httpClient.get(url);

      // Parse and return order book
      return this._parseOrderBook(data, type);
    } catch (error) {
      this.logger.error(`Failed to fetch ${type} order book:`, error.message);

      // Return empty order book on error
      return {
        type,
        error: error.message,
        bids: [],
        asks: [],
        timestamp: new Date().toISOString(),
        lastPrice: '0',
      };
    }
  }

  /**
   * Parse order book data from API response
   * @param {object} data - API response data
   * @param {string} type - Token type ('YES' or 'NO')
   * @returns {object} Parsed order book
   * @private
   */
  _parseOrderBook(data, type) {
    const orderBook = {
      type,
      bids: [], // Buy orders
      asks: [], // Sell orders
      timestamp: new Date().toISOString(),
      lastPrice: '0',
    };

    const result = data.result || data.data || data;

    // Parse buy orders and sort by price (high to low)
    if (result && result.bids) {
      orderBook.bids = result.bids
        .map((bid) => ({
          price: parseFloat(bid[0]),
          amount: parseFloat(bid[1]),
          total: parseFloat(bid[0]) * parseFloat(bid[1]),
        }))
        .sort((a, b) => b.price - a.price); // Buy orders: price high to low
    }

    // Parse sell orders and sort by price (low to high)
    if (result && result.asks) {
      orderBook.asks = result.asks
        .map((ask) => ({
          price: parseFloat(ask[0]),
          amount: parseFloat(ask[1]),
          total: parseFloat(ask[0]) * parseFloat(ask[1]),
        }))
        .sort((a, b) => a.price - b.price); // Sell orders: price low to high
    }

    // Parse last price
    if (result && result.last_price) {
      orderBook.lastPrice = result.last_price;
    }

    return orderBook;
  }

  /**
   * Get both YES and NO order books
   * @param {string|number} topicId - Topic ID
   * @returns {Promise<object>} Object containing YES and NO order books
   */
  async getBothOrderBooks(topicId) {
    this.logger.info(`Fetching both order books for topic ${topicId}`);

    const [yesBook, noBook] = await Promise.all([
      this.getOrderBook(topicId, 'YES'),
      this.getOrderBook(topicId, 'NO'),
    ]);

    return {
      YES: yesBook,
      NO: noBook,
    };
  }

  /**
   * Get best bid price (highest buy price)
   * @param {string|number} topicId - Topic ID
   * @param {string} type - Token type ('YES' or 'NO')
   * @returns {Promise<number>} Best bid price
   */
  async getBestBid(topicId, type) {
    const orderBook = await this.getOrderBook(topicId, type);

    if (orderBook.bids.length === 0) {
      return 0;
    }

    return orderBook.bids[0].price;
  }

  /**
   * Get best ask price (lowest sell price)
   * @param {string|number} topicId - Topic ID
   * @param {string} type - Token type ('YES' or 'NO')
   * @returns {Promise<number>} Best ask price
   */
  async getBestAsk(topicId, type) {
    const orderBook = await this.getOrderBook(topicId, type);

    if (orderBook.asks.length === 0) {
      return 0;
    }

    return orderBook.asks[0].price;
  }

  /**
   * Get mid price (average of best bid and best ask)
   * @param {string|number} topicId - Topic ID
   * @param {string} type - Token type ('YES' or 'NO')
   * @returns {Promise<number>} Mid price
   */
  async getMidPrice(topicId, type) {
    const [bestBid, bestAsk] = await Promise.all([
      this.getBestBid(topicId, type),
      this.getBestAsk(topicId, type),
    ]);

    if (bestBid === 0 || bestAsk === 0) {
      return 0;
    }

    return (bestBid + bestAsk) / 2;
  }

  /**
   * Get spread (difference between best ask and best bid)
   * @param {string|number} topicId - Topic ID
   * @param {string} type - Token type ('YES' or 'NO')
   * @returns {Promise<number>} Spread
   */
  async getSpread(topicId, type) {
    const [bestBid, bestAsk] = await Promise.all([
      this.getBestBid(topicId, type),
      this.getBestAsk(topicId, type),
    ]);

    if (bestBid === 0 || bestAsk === 0) {
      return 0;
    }

    return bestAsk - bestBid;
  }
}

module.exports = OrderBookModule;
