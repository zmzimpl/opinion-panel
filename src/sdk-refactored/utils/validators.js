/**
 * Validation Utilities
 * @module utils/validators
 */

const { ethers } = require('ethers');
const { ValidationError } = require('./errors');
const { Side, VolumeType, OrderQueryType } = require('../constants');

/**
 * Validate Ethereum address
 * @param {string} address - Address to validate
 * @param {string} fieldName - Field name for error message
 * @throws {ValidationError} If address is invalid
 */
function validateAddress(address, fieldName = 'address') {
  if (!address || typeof address !== 'string') {
    throw new ValidationError(`${fieldName} is required and must be a string`);
  }

  if (!ethers.isAddress(address)) {
    throw new ValidationError(`Invalid ${fieldName}: ${address}`);
  }
}

/**
 * Validate private key
 * @param {string} privateKey - Private key to validate
 * @throws {ValidationError} If private key is invalid
 */
function validatePrivateKey(privateKey) {
  if (!privateKey || typeof privateKey !== 'string') {
    throw new ValidationError('Private key is required and must be a string');
  }

  // Check if it's a valid hex string of 64 characters (with or without 0x prefix)
  const cleanKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;

  if (!/^[0-9a-fA-F]{64}$/.test(cleanKey)) {
    throw new ValidationError('Invalid private key format. Must be 64 hex characters.');
  }
}

/**
 * Validate price (0-100 range)
 * @param {string|number} price - Price to validate
 * @param {string} fieldName - Field name for error message
 * @throws {ValidationError} If price is invalid
 */
function validatePrice(price, fieldName = 'price') {
  const numPrice = parseFloat(price);

  if (isNaN(numPrice)) {
    throw new ValidationError(`${fieldName} must be a valid number`);
  }

  if (numPrice < 0 || numPrice > 100) {
    throw new ValidationError(`${fieldName} must be between 0 and 100, got ${numPrice}`);
  }
}

/**
 * Validate shares amount
 * @param {string|number} shares - Shares to validate
 * @throws {ValidationError} If shares is invalid
 */
function validateShares(shares) {
  const numShares = parseFloat(shares);

  if (isNaN(numShares)) {
    throw new ValidationError('Shares must be a valid number');
  }

  if (numShares <= 0) {
    throw new ValidationError('Shares must be greater than 0');
  }
}

/**
 * Validate order side
 * @param {number} side - Order side to validate
 * @throws {ValidationError} If side is invalid
 */
function validateSide(side) {
  if (side !== Side.BUY && side !== Side.SELL) {
    throw new ValidationError(`Invalid side: ${side}. Must be ${Side.BUY} (BUY) or ${Side.SELL} (SELL)`);
  }
}

/**
 * Validate volume type
 * @param {string} volumeType - Volume type to validate
 * @throws {ValidationError} If volume type is invalid
 */
function validateVolumeType(volumeType) {
  if (volumeType !== VolumeType.SHARES && volumeType !== VolumeType.AMOUNT) {
    throw new ValidationError(`Invalid volumeType: ${volumeType}. Must be '${VolumeType.SHARES}' or '${VolumeType.AMOUNT}'`);
  }
}

/**
 * Validate position (YES/NO)
 * @param {string} position - Position to validate
 * @throws {ValidationError} If position is invalid
 */
function validatePosition(position) {
  const positionUpper = position?.toUpperCase();

  if (positionUpper !== 'YES' && positionUpper !== 'NO') {
    throw new ValidationError(`Invalid position: ${position}. Must be 'YES' or 'NO'`);
  }
}

/**
 * Validate topic ID
 * @param {string|number} topicId - Topic ID to validate
 * @throws {ValidationError} If topic ID is invalid
 */
function validateTopicId(topicId) {
  const numTopicId = parseInt(topicId);

  if (isNaN(numTopicId) || numTopicId <= 0) {
    throw new ValidationError(`Invalid topicId: ${topicId}. Must be a positive integer`);
  }
}

/**
 * Validate token ID
 * @param {string} tokenId - Token ID to validate
 * @throws {ValidationError} If token ID is invalid
 */
function validateTokenId(tokenId) {
  if (!tokenId || typeof tokenId !== 'string') {
    throw new ValidationError('Token ID is required and must be a string');
  }

  // Token ID should be a numeric string
  if (!/^\d+$/.test(tokenId)) {
    throw new ValidationError(`Invalid token ID: ${tokenId}. Must be a numeric string`);
  }
}

/**
 * Validate order query type
 * @param {number} queryType - Query type to validate
 * @throws {ValidationError} If query type is invalid
 */
function validateOrderQueryType(queryType) {
  if (queryType !== OrderQueryType.OPEN && queryType !== OrderQueryType.CLOSED) {
    throw new ValidationError(`Invalid queryType: ${queryType}. Must be ${OrderQueryType.OPEN} (OPEN) or ${OrderQueryType.CLOSED} (CLOSED)`);
  }
}

/**
 * Validate pagination parameters
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @throws {ValidationError} If parameters are invalid
 */
function validatePagination(page, limit) {
  const numPage = parseInt(page);
  const numLimit = parseInt(limit);

  if (isNaN(numPage) || numPage < 1) {
    throw new ValidationError('Page must be a positive integer');
  }

  if (isNaN(numLimit) || numLimit < 1 || numLimit > 1000) {
    throw new ValidationError('Limit must be between 1 and 1000');
  }
}

/**
 * Validate required configuration
 * @param {object} config - Configuration object
 * @throws {ValidationError} If required fields are missing
 */
function validateConfig(config) {
  if (!config || typeof config !== 'object') {
    throw new ValidationError('Configuration must be an object');
  }

  if (!config.privateKey) {
    throw new ValidationError('privateKey is required in configuration');
  }

  if (!config.makerAddress) {
    throw new ValidationError('makerAddress is required in configuration');
  }

  validatePrivateKey(config.privateKey);
  validateAddress(config.makerAddress, 'makerAddress');

  // Validate optional fields if provided
  if (config.collateralTokenAddr) {
    validateAddress(config.collateralTokenAddr, 'collateralTokenAddr');
  }

  if (config.chainId !== undefined) {
    const numChainId = parseInt(config.chainId);
    if (isNaN(numChainId) || numChainId <= 0) {
      throw new ValidationError('chainId must be a positive integer');
    }
  }
}

module.exports = {
  validateAddress,
  validatePrivateKey,
  validatePrice,
  validateShares,
  validateSide,
  validateVolumeType,
  validatePosition,
  validateTopicId,
  validateTokenId,
  validateOrderQueryType,
  validatePagination,
  validateConfig,
};
