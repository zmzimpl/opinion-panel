/**
 * Opinion Trade Client
 * Main SDK client that composes all modules
 * @module client/OpinionTradeClient
 */

const Config = require('./Config');
const HttpClient = require('./HttpClient');
const SignerService = require('../services/SignerService');
const OrderBuilderService = require('../services/OrderBuilderService');
const TopicModule = require('../modules/TopicModule');
const OrderBookModule = require('../modules/OrderBookModule');
const OrderModule = require('../modules/OrderModule');
const TradeModule = require('../modules/TradeModule');
const Logger = require('../utils/logger');

/**
 * Opinion Trade SDK Client
 * Main entry point for interacting with Opinion Trade API
 */
class OpinionTradeClient {
  /**
   * Create OpinionTradeClient instance
   * @param {object} options - Configuration options
   * @param {string} options.privateKey - Private key of the signer
   * @param {string} options.makerAddress - Maker address (Gnosis Safe address)
   * @param {string} [options.authorizationToken] - Authorization token for API
   * @param {string} [options.collateralTokenAddr] - Collateral token address
   * @param {number} [options.chainId] - Chain ID
   * @param {string} [options.apiBaseUrl] - API base URL
   * @param {number} [options.timeout] - Request timeout in milliseconds
   * @param {number} [options.logLevel] - Log level (0: NONE, 1: ERROR, 2: WARN, 3: INFO, 4: DEBUG)
   * @param {string} [options.httpsProxy] - HTTPS proxy URL
   */
  constructor(options) {
    // Create configuration
    this.config = new Config(options);
    this.logger = new Logger(this.config.getLogLevel(), '[OpinionTradeClient]');

    this.logger.info('Initializing Opinion Trade SDK...');

    // Create core services
    this.httpClient = new HttpClient(this.config);
    this.signerService = new SignerService(
      this.config.getPrivateKey(),
      this.config.getLogLevel()
    );
    this.orderBuilderService = new OrderBuilderService(this.config.getLogLevel());

    // Create modules
    this.topics = new TopicModule(this.httpClient, this.config);
    this.orderBooks = new OrderBookModule(this.httpClient, this.config, this.topics);
    this.orders = new OrderModule(
      this.httpClient,
      this.config,
      this.signerService,
      this.orderBuilderService,
      this.topics
    );
    this.trades = new TradeModule(this.httpClient, this.config, this.signerService);

    this.logger.info('Opinion Trade SDK initialized successfully');
  }

  /**
   * Get signer address
   * @returns {string} Signer address
   */
  getSignerAddress() {
    return this.signerService.getSignerAddress();
  }

  /**
   * Get maker address
   * @returns {string} Maker address
   */
  getMakerAddress() {
    return this.config.getMakerAddress();
  }

  /**
   * Get configuration
   * @returns {object} Configuration object (without sensitive data)
   */
  getConfig() {
    return this.config.toJSON();
  }

  /**
   * Set authorization token
   * @param {string} token - Authorization token
   */
  setAuthToken(token) {
    this.httpClient.setAuthToken(token);
  }

  /**
   * Set log level
   * @param {number} level - Log level (0: NONE, 1: ERROR, 2: WARN, 3: INFO, 4: DEBUG)
   */
  setLogLevel(level) {
    this.logger.setLevel(level);
  }

  // ==================== Convenience Methods ====================
  // These methods provide backward compatibility with the original SDK

  /**
   * Create a limit order with token ID
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async createLimitOrder(params) {
    return this.orders.createLimitOrder(params);
  }

  /**
   * Create order by topic (auto-fetch token IDs)
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async createOrderByTopic(params) {
    return this.orders.createOrderByTopic(params);
  }

  /**
   * Buy by topic
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async buyByTopic(params) {
    return this.orders.buyByTopic(params);
  }

  /**
   * Sell by topic
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async sellByTopic(params) {
    return this.orders.sellByTopic(params);
  }

  /**
   * Buy with token ID
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async buy(params) {
    return this.orders.buy(params);
  }

  /**
   * Sell with token ID
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async sell(params) {
    return this.orders.sell(params);
  }

  /**
   * Get topic information
   * @param {string|number} topicId - Topic ID
   * @param {boolean} forceRefresh - Force refresh from API
   * @returns {Promise<object>} Topic information
   */
  async getTopicInfo(topicId, forceRefresh = false) {
    return this.topics.getTopicInfo(topicId, forceRefresh);
  }

  /**
   * Get open orders
   * @param {object} params - Query parameters
   * @returns {Promise<object>} Orders response
   */
  async getOpenOrders(params = {}) {
    return this.orders.getOpenOrders(params);
  }

  /**
   * Get closed orders
   * @param {object} params - Query parameters
   * @returns {Promise<object>} Orders response
   */
  async getClosedOrders(params = {}) {
    return this.orders.getClosedOrders(params);
  }

  /**
   * Query orders
   * @param {object} params - Query parameters
   * @returns {Promise<object>} Orders response
   */
  async queryOrders(params) {
    return this.orders.queryOrders(params);
  }

  /**
   * Cancel an order
   * @param {object} params - Cancel parameters
   * @returns {Promise<object>} API response
   */
  async cancelOrder(params) {
    return this.orders.cancelOrder(params);
  }

  /**
   * Query trade history
   * @param {object} params - Query parameters
   * @returns {Promise<object>} Trades response
   */
  async queryTrades(params) {
    return this.trades.queryTrades(params);
  }

  /**
   * Get all trades
   * @param {object} params - Query parameters
   * @returns {Promise<Array>} All trades
   */
  async getAllTrades(params = {}) {
    return this.trades.getAllTrades(params);
  }

  /**
   * Calculate profit/loss from trade history
   * @param {Array} trades - Trade history array
   * @returns {object} Profit/loss summary
   */
  calculateProfitLoss(trades) {
    return this.trades.calculateProfitLoss(trades);
  }

  /**
   * Get profit/loss for a topic
   * @param {object} params - Query parameters
   * @returns {Promise<object>} Profit/loss summary
   */
  async getProfitLoss(params) {
    return this.trades.getProfitLoss(params);
  }

  /**
   * Clear topic cache
   * @param {string|number} topicId - Topic ID (if null, clear all)
   * @returns {Promise<void>}
   */
  async clearTopicCache(topicId = null) {
    return this.topics.clearCache(topicId);
  }

  /**
   * List all cached topics
   * @returns {Promise<Array>} List of cached topics
   */
  async listCachedTopics() {
    return this.topics.listCachedTopics();
  }
}

module.exports = OpinionTradeClient;
