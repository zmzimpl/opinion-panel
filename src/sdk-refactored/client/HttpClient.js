/**
 * HTTP Client
 * @module client/HttpClient
 */

const axios = require('axios');
const { HttpsProxyAgent } = require('https-proxy-agent');
const { NetworkError, ApiError } = require('../utils/errors');
const { DEFAULT_USER_AGENT, MAX_CONTENT_LENGTH } = require('../constants');
const { formatAuthToken } = require('../utils/formatters');
const Logger = require('../utils/logger');

/**
 * HTTP Client for making API requests
 */
class HttpClient {
  /**
   * Create HTTP client instance
   * @param {Config} config - Configuration instance
   */
  constructor(config) {
    this.config = config;
    this.logger = new Logger(config.getLogLevel(), '[HttpClient]');

    // Build axios configuration
    this.axiosConfig = {
      timeout: config.getTimeout(),
      maxContentLength: MAX_CONTENT_LENGTH,
      maxBodyLength: MAX_CONTENT_LENGTH,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/plain, */*',
        Referer: 'https://app.opinion.trade/',
        Origin: 'https://app.opinion.trade',
        'User-Agent': DEFAULT_USER_AGENT,
      },
    };

    // Add authorization token if configured
    if (config.hasAuthToken()) {
      this.axiosConfig.headers['Authorization'] = formatAuthToken(
        config.getAuthorizationToken()
      );
    }

    // Add proxy support if configured
    if (config.hasProxy()) {
      const proxyUrl = config.getHttpsProxy();
      this.logger.info(`Using proxy: ${proxyUrl}`);
      this.axiosConfig.httpsAgent = new HttpsProxyAgent(proxyUrl);
      this.axiosConfig.proxy = false; // Disable axios default proxy handling
    }
  }

  /**
   * Make HTTP GET request
   * @param {string} url - Request URL
   * @param {object} [options] - Additional request options
   * @returns {Promise<object>} Response data
   * @throws {NetworkError|ApiError}
   */
  async get(url, options = {}) {
    return this._makeRequest('GET', url, null, options);
  }

  /**
   * Make HTTP POST request
   * @param {string} url - Request URL
   * @param {object} data - Request payload
   * @param {object} [options] - Additional request options
   * @returns {Promise<object>} Response data
   * @throws {NetworkError|ApiError}
   */
  async post(url, data, options = {}) {
    return this._makeRequest('POST', url, data, options);
  }

  /**
   * Internal: Make HTTP request
   * @private
   * @param {string} method - HTTP method
   * @param {string} url - Request URL
   * @param {object|null} data - Request payload
   * @param {object} options - Additional options
   * @returns {Promise<object>} Response data
   * @throws {NetworkError|ApiError}
   */
  async _makeRequest(method, url, data = null, options = {}) {
    try {
      const config = {
        ...this.axiosConfig,
        ...options,
        method,
        url,
      };

      if (data) {
        config.data = data;
      }

      this.logger.debug(`${method} ${url}`);
      if (data) {
        this.logger.debug('Request payload:', JSON.stringify(data, null, 2));
      }

      const response = await axios(config);

      this.logger.debug('Response status:', response.status);
      this.logger.debug('Response data:', JSON.stringify(response.data, null, 2));

      // Check API error code
      if (response.data.errno !== undefined && response.data.errno !== 0) {
        throw new ApiError(
          `API error (errno: ${response.data.errno}): ${response.data.errmsg || 'Unknown error'}`,
          response.data.errno,
          response.data.errmsg || 'Unknown error',
          response.data
        );
      }

      return response.data;
    } catch (error) {
      // If it's already our custom error, re-throw it
      if (error instanceof ApiError) {
        throw error;
      }

      // Handle axios errors
      if (error.response) {
        // HTTP error response
        this.logger.error(`HTTP ${error.response.status}:`, error.response.statusText);
        throw new NetworkError(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
          {
            status: error.response.status,
            statusText: error.response.statusText,
            data: error.response.data,
          }
        );
      } else if (error.request) {
        // No response received
        this.logger.error('No response from server:', error.message);
        throw new NetworkError(`No response from server: ${error.message}`, {
          originalError: error.message,
        });
      } else {
        // Other errors
        this.logger.error('Request error:', error.message);
        throw new NetworkError(`Request error: ${error.message}`, {
          originalError: error.message,
        });
      }
    }
  }

  /**
   * Set authorization token
   * @param {string} token - Authorization token
   */
  setAuthToken(token) {
    if (token) {
      this.axiosConfig.headers['Authorization'] = formatAuthToken(token);
    } else {
      delete this.axiosConfig.headers['Authorization'];
    }
  }

  /**
   * Get authorization token
   * @returns {string|undefined} Authorization token
   */
  getAuthToken() {
    return this.axiosConfig.headers['Authorization'];
  }
}

module.exports = HttpClient;
