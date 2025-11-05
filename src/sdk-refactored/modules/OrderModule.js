/**
 * Order Module
 * @module modules/OrderModule
 */

const { API_ENDPOINTS, Side, VolumeType, OrderQueryType } = require('../constants');
const {
  validateTopicId,
  validateTokenId,
  validatePosition,
  validateOrderQueryType,
  validatePagination,
} = require('../utils/validators');
const { OrderError } = require('../utils/errors');
const Logger = require('../utils/logger');

/**
 * Order Module for managing orders
 */
class OrderModule {
  /**
   * Create order module instance
   * @param {HttpClient} httpClient - HTTP client instance
   * @param {Config} config - Configuration instance
   * @param {SignerService} signerService - Signer service instance
   * @param {OrderBuilderService} orderBuilderService - Order builder service instance
   * @param {TopicModule} topicModule - Topic module instance
   */
  constructor(httpClient, config, signerService, orderBuilderService, topicModule) {
    this.httpClient = httpClient;
    this.config = config;
    this.signerService = signerService;
    this.orderBuilderService = orderBuilderService;
    this.topicModule = topicModule;
    this.logger = new Logger(config.getLogLevel(), '[OrderModule]');
  }

  /**
   * Create a limit order
   * @param {object} params - Order parameters
   * @param {string} params.topicId - Topic ID
   * @param {string} params.tokenId - Token ID
   * @param {string} params.limitPrice - Limit price (0-100)
   * @param {string} params.shares - Number of shares
   * @param {number} params.side - Order side (0: BUY, 1: SELL)
   * @param {string} [params.volumeType] - Volume type
   * @param {string} [params.buyInputVal] - Buy input value
   * @param {boolean} [params.isStableCoin] - Whether collateral is stablecoin
   * @param {string} [params.safeRate] - Safe rate
   * @returns {Promise<object>} API response
   */
  async createLimitOrder(params) {
    const {
      topicId,
      tokenId,
      limitPrice,
      shares,
      side,
      volumeType = VolumeType.SHARES,
      buyInputVal = '0',
      isStableCoin = true,
      safeRate = '0',
    } = params;

    try {
      validateTopicId(topicId);
      validateTokenId(tokenId);

      this.logger.info('Creating limit order...');
      this.logger.debug('Parameters:', {
        topicId,
        tokenId,
        limitPrice,
        shares,
        side: side === Side.BUY ? 'BUY' : 'SELL',
        volumeType,
      });

      // Step 1: Build order parameters
      const orderParams = this.orderBuilderService.buildOrderParams({
        maker: this.config.getMakerAddress(),
        signer: this.signerService.getSignerAddress(),
        tokenId,
        limitPrice,
        shares,
        side,
        volumeType,
        buyInputVal,
        isStableCoin,
      });

      this.logger.debug('Order parameters built');

      // Step 2: Sign the order
      const signedOrder = await this.signerService.buildSignedOrder(orderParams);

      this.logger.info('Order signed successfully');
      this.logger.debug('Signature:', signedOrder.signature);

      // Step 3: Build API payload
      const apiPayload = this.orderBuilderService.buildApiPayload({
        signedOrder,
        topicId,
        limitPrice,
        collateralTokenAddr: this.config.getCollateralTokenAddr(),
        chainId: this.config.getChainId(),
        isStableCoin,
        safeRate,
      });

      this.logger.debug('API payload built');

      // Step 4: Submit order to API
      const response = await this._submitOrder(apiPayload);

      this.logger.info('Order submitted successfully');

      return response;
    } catch (error) {
      this.logger.error('Failed to create limit order:', error.message);
      throw error;
    }
  }

  /**
   * Submit order to API
   * @param {object} payload - Order payload
   * @returns {Promise<object>} API response
   * @private
   */
  async _submitOrder(payload) {
    const url = `${this.config.getApiBaseUrl()}${API_ENDPOINTS.SUBMIT_ORDER}`;

    this.logger.debug('Submitting order to API...');
    this.logger.debug('API URL:', url);

    if (!this.config.hasAuthToken()) {
      this.logger.warn('No authorization token provided. API call may fail.');
    }

    const responseData = await this.httpClient.post(url, payload);

    return responseData;
  }

  /**
   * Create order by topic (auto-fetch token IDs)
   * @param {object} params - Order parameters
   * @param {string} params.topicId - Topic ID
   * @param {string} params.position - Position ('YES' or 'NO')
   * @param {string} params.limitPrice - Limit price (0-100)
   * @param {string} params.shares - Number of shares
   * @param {number} params.side - Order side (0: BUY, 1: SELL)
   * @returns {Promise<object>} API response
   */
  async createOrderByTopic(params) {
    const { topicId, position, limitPrice, shares, side, ...otherParams } = params;

    validateTopicId(topicId);
    validatePosition(position);

    this.logger.info(`Fetching topic info for Topic ${topicId}...`);

    // Fetch topic info to get token ID
    const tokenId = await this.topicModule.getTokenIdByPosition(topicId, position);

    const topicInfo = await this.topicModule.getTopicInfo(topicId);
    this.logger.info(`Topic: ${topicInfo.title}`);
    this.logger.info(`Token ID (${position.toUpperCase()}): ${tokenId}`);

    // Create order with the fetched token ID
    return await this.createLimitOrder({
      topicId,
      tokenId,
      limitPrice,
      shares,
      side,
      ...otherParams,
    });
  }

  /**
   * Buy by topic
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async buyByTopic(params) {
    return this.createOrderByTopic({
      ...params,
      side: Side.BUY,
    });
  }

  /**
   * Sell by topic
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async sellByTopic(params) {
    return this.createOrderByTopic({
      ...params,
      side: Side.SELL,
    });
  }

  /**
   * Buy with token ID
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async buy(params) {
    return this.createLimitOrder({
      ...params,
      side: Side.BUY,
    });
  }

  /**
   * Sell with token ID
   * @param {object} params - Order parameters
   * @returns {Promise<object>} API response
   */
  async sell(params) {
    return this.createLimitOrder({
      ...params,
      side: Side.SELL,
    });
  }

  /**
   * Query orders
   * @param {object} params - Query parameters
   * @param {string} params.walletAddress - Wallet address
   * @param {number} params.queryType - Query type (1: OPEN, 2: CLOSED)
   * @param {string|number} [params.topicId] - Topic ID (optional)
   * @param {number} [params.page] - Page number
   * @param {number} [params.limit] - Items per page
   * @returns {Promise<object>} Orders response with list and total
   */
  async queryOrders(params) {
    const { walletAddress, queryType, topicId, page = 1, limit = 10 } = params;

    validateOrderQueryType(queryType);
    validatePagination(page, limit);

    try {
      // Build URL with query parameters
      let url = `${this.config.getApiBaseUrl()}${API_ENDPOINTS.QUERY_ORDERS}?page=${page}&limit=${limit}&walletAddress=${walletAddress}&queryType=${queryType}`;

      if (topicId) {
        validateTopicId(topicId);
        url += `&topicId=${topicId}`;
      }

      if (!this.config.hasAuthToken()) {
        this.logger.warn('No authorization token provided. API call may fail.');
      }

      const responseData = await this.httpClient.get(url);

      // Handle empty orders: convert null to empty array
      const result = responseData.result || {};
      const list = result.list || [];
      const total = result.total || 0;

      return {
        list,
        total,
      };
    } catch (error) {
      this.logger.error('Query orders error:', error.message);
      throw error;
    }
  }

  /**
   * Get open orders
   * @param {object} params - Query parameters
   * @returns {Promise<object>} Orders response
   */
  async getOpenOrders(params = {}) {
    const walletAddress = params.walletAddress || this.signerService.getSignerAddress();

    return this.queryOrders({
      ...params,
      walletAddress,
      queryType: OrderQueryType.OPEN,
    });
  }

  /**
   * Get closed orders
   * @param {object} params - Query parameters
   * @returns {Promise<object>} Orders response
   */
  async getClosedOrders(params = {}) {
    const walletAddress = params.walletAddress || this.signerService.getSignerAddress();

    return this.queryOrders({
      ...params,
      walletAddress,
      queryType: OrderQueryType.CLOSED,
    });
  }

  /**
   * Cancel an order
   * @param {object} params - Cancel parameters
   * @param {string} params.transNo - Transaction number (order ID)
   * @param {number} [params.chainId] - Chain ID
   * @returns {Promise<object>} API response
   */
  async cancelOrder(params) {
    const { transNo, chainId = this.config.getChainId() } = params;

    if (!transNo) {
      throw new OrderError('transNo (order ID) is required');
    }

    try {
      const url = `${this.config.getApiBaseUrl()}${API_ENDPOINTS.CANCEL_ORDER}`;

      this.logger.info('Cancelling order...');
      this.logger.debug('Order ID:', transNo);
      this.logger.debug('Chain ID:', chainId);

      const payload = {
        trans_no: transNo,
        chainId: chainId,
      };

      if (!this.config.hasAuthToken()) {
        this.logger.warn('No authorization token provided. API call may fail.');
      }

      const responseData = await this.httpClient.post(url, payload);

      this.logger.info('Order cancelled successfully');

      return responseData;
    } catch (error) {
      this.logger.error('Cancel order error:', error.message);
      throw error;
    }
  }
}

module.exports = OrderModule;
