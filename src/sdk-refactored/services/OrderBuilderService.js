/**
 * Order Builder Service
 * @module services/OrderBuilderService
 */

const { Side, VolumeType, TradingMethod } = require('../constants');
const { calculateOrderAmounts } = require('../utils/calculations');
const { formatPriceForApi } = require('../utils/formatters');
const {
  validatePrice,
  validateShares,
  validateSide,
  validateVolumeType,
  validateTokenId,
} = require('../utils/validators');
const { OrderError } = require('../utils/errors');
const Logger = require('../utils/logger');

/**
 * Order Builder Service for constructing order parameters
 */
class OrderBuilderService {
  /**
   * Create order builder service instance
   * @param {number} logLevel - Log level
   */
  constructor(logLevel) {
    this.logger = new Logger(logLevel, '[OrderBuilderService]');
  }

  /**
   * Build order parameters for signing
   * @param {object} params
   * @param {string} params.maker - Maker address (Gnosis Safe)
   * @param {string} params.signer - Signer address (Owner)
   * @param {string} params.tokenId - Token ID (YES or NO position)
   * @param {string} params.limitPrice - Limit price (0-100)
   * @param {string} params.shares - Number of shares
   * @param {number} params.side - Order side (0: BUY, 1: SELL)
   * @param {string} [params.volumeType] - Volume type ('Shares' or 'Amount')
   * @param {string} [params.buyInputVal] - Buy input value
   * @param {boolean} [params.isStableCoin] - Whether collateral is stablecoin
   * @param {string} [params.expiration] - Expiration timestamp
   * @param {string} [params.feeRateBps] - Fee rate in bps
   * @returns {object} Order parameters ready for signing
   */
  buildOrderParams(params) {
    try {
      const {
        maker,
        signer,
        tokenId,
        limitPrice,
        shares,
        side,
        volumeType = VolumeType.SHARES,
        buyInputVal = '0',
        isStableCoin = true,
        expiration = '0',
        feeRateBps = '0',
      } = params;

      // Validate parameters
      validateTokenId(tokenId);
      validatePrice(limitPrice);
      validateShares(shares);
      validateSide(side);
      validateVolumeType(volumeType);

      // Calculate makerAmount and takerAmount
      const { makerAmount, takerAmount } = calculateOrderAmounts({
        side,
        shares,
        limitPrice,
        volumeType,
        buyInputVal,
        isStableCoin,
      });

      this.logger.debug('Order amounts calculated:', { makerAmount, takerAmount });

      // Build order parameters
      const orderParams = {
        maker,
        signer,
        tokenId,
        makerAmount,
        takerAmount,
        side,
        expiration,
        feeRateBps,
      };

      return orderParams;
    } catch (error) {
      this.logger.error('Failed to build order params:', error.message);
      throw new OrderError('Failed to build order parameters', {
        originalError: error.message,
      });
    }
  }

  /**
   * Build API request payload for submitting order
   * @param {object} params
   * @param {object} params.signedOrder - Signed order object
   * @param {string} params.topicId - Topic ID
   * @param {string} params.limitPrice - Limit price (0-100)
   * @param {string} params.collateralTokenAddr - Collateral token address
   * @param {number} params.chainId - Chain ID
   * @param {boolean} [params.isStableCoin] - Whether collateral is stablecoin
   * @param {string} [params.safeRate] - Safe rate
   * @returns {object} API request payload
   */
  buildApiPayload(params) {
    try {
      const {
        signedOrder,
        topicId,
        limitPrice,
        collateralTokenAddr,
        chainId,
        isStableCoin = true,
        safeRate = '0',
      } = params;

      // Calculate price for API
      // If stablecoin: price / 100 rounded to 3 decimals, else: price as is
      const apiPrice = isStableCoin ? formatPriceForApi(limitPrice) : limitPrice;

      this.logger.debug('API price:', apiPrice);

      // Build API payload
      const payload = {
        topicId: parseInt(topicId),
        contractAddress: '',
        price: apiPrice,
        tradingMethod: TradingMethod.LIMIT,
        salt: signedOrder.salt,
        maker: signedOrder.maker,
        signer: signedOrder.signer,
        taker: signedOrder.taker,
        tokenId: signedOrder.tokenId,
        makerAmount: signedOrder.makerAmount,
        takerAmount: signedOrder.takerAmount,
        expiration: signedOrder.expiration,
        nonce: signedOrder.nonce,
        feeRateBps: signedOrder.feeRateBps,
        side: String(signedOrder.side),
        signatureType: String(signedOrder.signatureType),
        signature: signedOrder.signature,
        timestamp: Math.round(Date.now() / 1000),
        sign: signedOrder.signature,
        safeRate,
        orderExpTime: signedOrder.expiration,
        currencyAddress: collateralTokenAddr,
        chainId,
      };

      return payload;
    } catch (error) {
      this.logger.error('Failed to build API payload:', error.message);
      throw new OrderError('Failed to build API payload', {
        originalError: error.message,
      });
    }
  }

  /**
   * Validate order parameters before signing
   * @param {object} params - Order parameters to validate
   * @throws {OrderError} If validation fails
   */
  validateOrderParams(params) {
    const requiredFields = ['maker', 'signer', 'tokenId', 'limitPrice', 'shares', 'side'];

    for (const field of requiredFields) {
      if (!params[field] && params[field] !== 0) {
        throw new OrderError(`Missing required field: ${field}`);
      }
    }

    validatePrice(params.limitPrice);
    validateShares(params.shares);
    validateSide(params.side);
    validateTokenId(params.tokenId);
  }
}

module.exports = OrderBuilderService;
