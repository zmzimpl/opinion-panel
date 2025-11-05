/**
 * Topic Module
 * @module modules/TopicModule
 */

const path = require('path');
const { API_ENDPOINTS, CACHE_DIR } = require('../constants');
const { validateTopicId, validatePosition } = require('../utils/validators');
const { ApiError } = require('../utils/errors');
const CacheService = require('../services/CacheService');
const Logger = require('../utils/logger');

/**
 * Topic Module for managing prediction market topics
 */
class TopicModule {
  /**
   * Create topic module instance
   * @param {HttpClient} httpClient - HTTP client instance
   * @param {Config} config - Configuration instance
   */
  constructor(httpClient, config) {
    this.httpClient = httpClient;
    this.config = config;
    this.logger = new Logger(config.getLogLevel(), '[TopicModule]');

    // Initialize cache service
    const cacheDir = path.join(process.cwd(), CACHE_DIR);
    this.cache = new CacheService(cacheDir, undefined, config.getLogLevel());
  }

  /**
   * Get topic information (with caching)
   * @param {string|number} topicId - Topic ID
   * @param {boolean} forceRefresh - Force refresh from API
   * @returns {Promise<object>} Topic information
   */
  async getTopicInfo(topicId, forceRefresh = false) {
    validateTopicId(topicId);

    const cacheKey = `topic_${topicId}`;

    // Try to load from cache if not forcing refresh
    if (!forceRefresh) {
      const cached = await this.cache.get(cacheKey);
      if (cached) {
        this.logger.info(`Topic ${topicId} loaded from cache`);
        return cached;
      }
    }

    // Fetch from API
    this.logger.info(`Fetching topic ${topicId} from API...`);

    const url = `${this.config.getApiBaseUrl()}${API_ENDPOINTS.TOPIC_INFO}/${topicId}`;
    const data = await this.httpClient.get(url);

    // Parse topic info
    const topicInfo = this._parseTopicInfo(data);

    // Save to cache
    await this.cache.set(cacheKey, topicInfo);

    return topicInfo;
  }

  /**
   * Parse topic information from API response
   * @param {object} data - API response data
   * @returns {object} Parsed topic information
   * @private
   */
  _parseTopicInfo(data) {
    const result = data.result || data.data || data;

    if (!result || !result.data) {
      throw new ApiError('Invalid topic data received from API');
    }

    const topicData = result.data;

    // Extract key information
    const topicInfo = {
      topicId: topicData.topicId,
      title: topicData.title,
      status: topicData.status,
      chainId: topicData.chainId,

      // Question ID (for order book queries)
      questionId: topicData.questionId,

      // Token IDs
      yesToken: topicData.yesPos,
      noToken: topicData.noPos || this._calculateNoToken(topicData.yesPos),

      // Price information
      yesPrice: topicData.yesMarketPrice,
      noPrice: topicData.noMarketPrice,

      // Other information
      volume: topicData.volume,
      totalPrice: topicData.totalPrice,
      cutoffTime: topicData.cutoffTime,

      // Raw data (preserved for future use)
      raw: topicData,
    };

    return topicInfo;
  }

  /**
   * Calculate NO token ID (if not provided by API)
   * @param {string} yesToken - YES token ID
   * @returns {string|null} NO token ID
   * @private
   */
  _calculateNoToken(yesToken) {
    // If API doesn't provide NO token, return null
    // In practice, API should always provide it
    return null;
  }

  /**
   * Get token ID by position (YES/NO)
   * @param {string|number} topicId - Topic ID
   * @param {string} position - Position ('YES' or 'NO')
   * @returns {Promise<string>} Token ID
   */
  async getTokenIdByPosition(topicId, position) {
    validateTopicId(topicId);
    validatePosition(position);

    const topicInfo = await this.getTopicInfo(topicId);
    const positionUpper = position.toUpperCase();

    const tokenId = positionUpper === 'YES' ? topicInfo.yesToken : topicInfo.noToken;

    if (!tokenId) {
      throw new ApiError(`${positionUpper} token ID not found for topic ${topicId}`);
    }

    return tokenId;
  }

  /**
   * Get order book configuration for a topic
   * @param {string|number} topicId - Topic ID
   * @returns {Promise<object>} Order book configuration
   */
  async getOrderBookConfig(topicId) {
    validateTopicId(topicId);

    const topicInfo = await this.getTopicInfo(topicId);

    if (!topicInfo.noToken) {
      this.logger.warn('NO token ID not found, may need additional API call');
    }

    return {
      questionId: topicInfo.questionId,
      tokens: {
        YES: topicInfo.yesToken,
        NO: topicInfo.noToken,
      },
      chainId: topicInfo.chainId,
      title: topicInfo.title,
    };
  }

  /**
   * Clear topic cache
   * @param {string|number} topicId - Topic ID (if null, clear all)
   * @returns {Promise<void>}
   */
  async clearCache(topicId = null) {
    if (topicId) {
      validateTopicId(topicId);
      const cacheKey = `topic_${topicId}`;
      await this.cache.delete(cacheKey);
      this.logger.info(`Topic ${topicId} cache cleared`);
    } else {
      await this.cache.clear();
      this.logger.info('All topic cache cleared');
    }
  }

  /**
   * List all cached topics
   * @returns {Promise<Array>} List of cached topics
   */
  async listCachedTopics() {
    const entries = await this.cache.list();

    // Filter only topic caches
    return entries.filter((entry) => entry.key.startsWith('topic_'));
  }

  /**
   * Cleanup expired cache entries
   * @returns {Promise<number>} Number of entries deleted
   */
  async cleanupCache() {
    return await this.cache.cleanup();
  }
}

module.exports = TopicModule;
