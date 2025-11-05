/**
 * Configuration Manager
 * @module client/Config
 */

const {
  CHAIN_ID,
  COLLATERAL_TOKEN_ADDRESS,
  API_BASE_URL,
  DEFAULT_TIMEOUT,
  LogLevel,
} = require('../constants');
const { validateConfig } = require('../utils/validators');
const { normalizeAddress } = require('../utils/formatters');

/**
 * Configuration class for SDK
 */
class Config {
  /**
   * Create configuration instance
   * @param {object} options - Configuration options
   * @param {string} options.privateKey - Private key of the signer
   * @param {string} options.makerAddress - Maker address (Gnosis Safe address)
   * @param {string} [options.authorizationToken] - Authorization token for API
   * @param {string} [options.collateralTokenAddr] - Collateral token address
   * @param {number} [options.chainId] - Chain ID
   * @param {string} [options.apiBaseUrl] - API base URL
   * @param {number} [options.timeout] - Request timeout in milliseconds
   * @param {number} [options.logLevel] - Log level
   * @param {string} [options.httpsProxy] - HTTPS proxy URL
   */
  constructor(options) {
    // Validate required fields
    validateConfig(options);

    // Core configuration
    this.privateKey = options.privateKey;
    this.makerAddress = normalizeAddress(options.makerAddress);
    this.authorizationToken = options.authorizationToken || null;

    // Optional configuration with defaults
    this.collateralTokenAddr = options.collateralTokenAddr
      ? normalizeAddress(options.collateralTokenAddr)
      : COLLATERAL_TOKEN_ADDRESS;

    this.chainId = options.chainId || CHAIN_ID;
    this.apiBaseUrl = options.apiBaseUrl || API_BASE_URL;
    this.timeout = options.timeout || DEFAULT_TIMEOUT;
    this.logLevel = options.logLevel !== undefined ? options.logLevel : LogLevel.INFO;

    // Proxy configuration (from options or environment)
    this.httpsProxy = options.httpsProxy || process.env.HTTPS_PROXY || null;
  }

  /**
   * Get private key
   * @returns {string} Private key
   */
  getPrivateKey() {
    return this.privateKey;
  }

  /**
   * Get maker address
   * @returns {string} Maker address
   */
  getMakerAddress() {
    return this.makerAddress;
  }

  /**
   * Get authorization token
   * @returns {string|null} Authorization token
   */
  getAuthorizationToken() {
    return this.authorizationToken;
  }

  /**
   * Get collateral token address
   * @returns {string} Collateral token address
   */
  getCollateralTokenAddr() {
    return this.collateralTokenAddr;
  }

  /**
   * Get chain ID
   * @returns {number} Chain ID
   */
  getChainId() {
    return this.chainId;
  }

  /**
   * Get API base URL
   * @returns {string} API base URL
   */
  getApiBaseUrl() {
    return this.apiBaseUrl;
  }

  /**
   * Get request timeout
   * @returns {number} Timeout in milliseconds
   */
  getTimeout() {
    return this.timeout;
  }

  /**
   * Get log level
   * @returns {number} Log level
   */
  getLogLevel() {
    return this.logLevel;
  }

  /**
   * Get HTTPS proxy URL
   * @returns {string|null} Proxy URL
   */
  getHttpsProxy() {
    return this.httpsProxy;
  }

  /**
   * Check if authorization token is configured
   * @returns {boolean} True if token is configured
   */
  hasAuthToken() {
    return !!this.authorizationToken;
  }

  /**
   * Check if proxy is configured
   * @returns {boolean} True if proxy is configured
   */
  hasProxy() {
    return !!this.httpsProxy;
  }

  /**
   * Convert to JSON-safe object (excluding sensitive data)
   * @returns {object} Config object without private key
   */
  toJSON() {
    return {
      makerAddress: this.makerAddress,
      collateralTokenAddr: this.collateralTokenAddr,
      chainId: this.chainId,
      apiBaseUrl: this.apiBaseUrl,
      timeout: this.timeout,
      logLevel: this.logLevel,
      hasAuthToken: this.hasAuthToken(),
      hasProxy: this.hasProxy(),
    };
  }
}

module.exports = Config;
