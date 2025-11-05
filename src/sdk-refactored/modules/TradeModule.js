/**
 * Trade Module
 * @module modules/TradeModule
 */

const { API_ENDPOINTS } = require('../constants');
const { validateTopicId, validatePagination } = require('../utils/validators');
const { calculateProfitLoss } = require('../utils/calculations');
const Logger = require('../utils/logger');

/**
 * Trade Module for managing trade history and profit/loss
 */
class TradeModule {
  /**
   * Create trade module instance
   * @param {HttpClient} httpClient - HTTP client instance
   * @param {Config} config - Configuration instance
   * @param {SignerService} signerService - Signer service instance
   */
  constructor(httpClient, config, signerService) {
    this.httpClient = httpClient;
    this.config = config;
    this.signerService = signerService;
    this.logger = new Logger(config.getLogLevel(), '[TradeModule]');
  }

  /**
   * Query trade history
   * @param {object} params - Query parameters
   * @param {string} params.walletAddress - Wallet address
   * @param {string|number} [params.topicId] - Topic ID (optional)
   * @param {number} [params.page] - Page number
   * @param {number} [params.limit] - Items per page
   * @returns {Promise<object>} Trades response with list and total
   */
  async queryTrades(params) {
    const { walletAddress, topicId, page = 1, limit = 10 } = params;

    validatePagination(page, limit);

    if (!walletAddress) {
      throw new Error('walletAddress is required');
    }

    try {
      // Build URL with query parameters
      let url = `${this.config.getApiBaseUrl()}${API_ENDPOINTS.QUERY_TRADES}?page=${page}&limit=${limit}&walletAddress=${walletAddress}`;

      if (topicId) {
        validateTopicId(topicId);
        url += `&topicId=${topicId}`;
      }

      if (!this.config.hasAuthToken()) {
        this.logger.warn('No authorization token provided. API call may fail.');
      }

      const responseData = await this.httpClient.get(url);

      // Handle empty trades: convert null to empty array
      const result = responseData.result || {};
      const list = result.list || [];
      const total = result.total || 0;

      this.logger.debug(`Found ${total} trade(s), showing ${list.length}`);

      return {
        list,
        total,
      };
    } catch (error) {
      this.logger.error('Query trades error:', error.message);
      throw error;
    }
  }

  /**
   * Get all trades for a wallet (automatically fetches all pages)
   * @param {object} params - Query parameters
   * @param {string} [params.walletAddress] - Wallet address (default: signer address)
   * @param {string|number} [params.topicId] - Topic ID (optional)
   * @returns {Promise<Array>} All trades
   */
  async getAllTrades(params = {}) {
    const walletAddress = params.walletAddress || this.signerService.getSignerAddress();
    const topicId = params.topicId;

    const allTrades = [];
    let page = 1;
    const limit = 200; // Fetch 200 items per page to reduce requests

    this.logger.info(`Fetching all trades for wallet ${walletAddress}...`);

    while (true) {
      const result = await this.queryTrades({
        walletAddress,
        topicId,
        page,
        limit,
      });

      allTrades.push(...result.list);

      // If we've fetched all records, exit loop
      if (allTrades.length >= result.total) {
        break;
      }

      page++;
    }

    this.logger.info(`Fetched total ${allTrades.length} trades`);

    return allTrades;
  }

  /**
   * Calculate profit/loss from trade history
   *
   * Logic:
   * - Only count successful trades (status=2)
   * - Split: Buy at 0.5 price → net inflow
   * - Buy: Buy at lastPrice → net inflow
   * - Merge: Sell at 0.5 price → net outflow
   * - Sell: Sell at lastPrice → net outflow
   * - Fee: Fee in USDT → net inflow
   *
   * P/L = Total Outflow - Total Inflow - Total Fees
   *
   * @param {Array} trades - Trade history array
   * @returns {object} Profit/loss summary with details
   */
  calculateProfitLoss(trades) {
    return calculateProfitLoss(trades);
  }

  /**
   * Get profit/loss for a specific topic
   * @param {object} params - Query parameters
   * @param {string|number} params.topicId - Topic ID
   * @param {string} [params.walletAddress] - Wallet address (default: signer address)
   * @returns {Promise<object>} Profit/loss summary
   */
  async getProfitLoss(params) {
    const { topicId, walletAddress } = params;

    validateTopicId(topicId);

    this.logger.info(`Calculating profit/loss for Topic ${topicId}...`);

    // Get all trade history
    const trades = await this.getAllTrades({
      walletAddress,
      topicId,
    });

    // Calculate profit/loss
    const result = this.calculateProfitLoss(trades);

    this.logger.info('Profit/Loss calculated:');
    this.logger.info(`  Total Inflow (Cost): ${result.totalInflow.toFixed(4)} USDT`);
    this.logger.info(`  Total Outflow (Revenue): ${result.totalOutflow.toFixed(4)} USDT`);
    this.logger.info(`  Total Fees: ${result.totalFees.toFixed(4)} USDT`);
    this.logger.info(`  Profit/Loss: ${result.profitLoss.toFixed(4)} USDT`);

    return result;
  }

  /**
   * Get profit/loss for all topics
   * @param {object} params - Query parameters
   * @param {string} [params.walletAddress] - Wallet address (default: signer address)
   * @returns {Promise<object>} Profit/loss summary for all topics
   */
  async getAllProfitLoss(params = {}) {
    const { walletAddress } = params;

    this.logger.info('Calculating profit/loss for all topics...');

    // Get all trade history (no topic filter)
    const trades = await this.getAllTrades({
      walletAddress,
    });

    // Calculate profit/loss
    const result = this.calculateProfitLoss(trades);

    this.logger.info('Overall Profit/Loss calculated:');
    this.logger.info(`  Total Inflow (Cost): ${result.totalInflow.toFixed(4)} USDT`);
    this.logger.info(`  Total Outflow (Revenue): ${result.totalOutflow.toFixed(4)} USDT`);
    this.logger.info(`  Total Fees: ${result.totalFees.toFixed(4)} USDT`);
    this.logger.info(`  Profit/Loss: ${result.profitLoss.toFixed(4)} USDT`);

    return result;
  }

  /**
   * Get trade summary statistics
   * @param {object} params - Query parameters
   * @param {string|number} [params.topicId] - Topic ID (optional)
   * @param {string} [params.walletAddress] - Wallet address (default: signer address)
   * @returns {Promise<object>} Trade summary statistics
   */
  async getTradeSummary(params = {}) {
    const { topicId, walletAddress } = params;

    const trades = await this.getAllTrades({
      walletAddress,
      topicId,
    });

    const summary = {
      totalTrades: trades.length,
      successfulTrades: 0,
      failedTrades: 0,
      buyTrades: 0,
      sellTrades: 0,
      splitTrades: 0,
      mergeTrades: 0,
      totalVolume: 0,
      totalFees: 0,
    };

    trades.forEach((trade) => {
      if (trade.status === 2) {
        summary.successfulTrades++;
      } else {
        summary.failedTrades++;
      }

      const shares = parseFloat(trade.shares || 0);
      const lastPrice = parseFloat(trade.lastPrice || 0);
      const fee = parseFloat(trade.fee || 0) / 1e18;

      summary.totalFees += fee;

      if (trade.side === 'Buy') {
        summary.buyTrades++;
        summary.totalVolume += shares * lastPrice;
      } else if (trade.side === 'Sell') {
        summary.sellTrades++;
        summary.totalVolume += shares * lastPrice;
      } else if (trade.side === 'Split') {
        summary.splitTrades++;
        summary.totalVolume += shares * 0.5;
      } else if (trade.side === 'Merge') {
        summary.mergeTrades++;
        summary.totalVolume += shares * 0.5;
      }
    });

    return summary;
  }
}

module.exports = TradeModule;
