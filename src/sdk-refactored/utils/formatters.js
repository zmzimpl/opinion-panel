/**
 * Formatter Utilities
 * @module utils/formatters
 */

const { ethers } = require('ethers');

/**
 * Normalize address to lowercase with 0x prefix
 * @param {string} address - Address to normalize
 * @returns {string} Normalized address
 */
function normalizeAddress(address) {
  if (!ethers.isAddress(address)) {
    throw new Error(`Invalid address: ${address}`);
  }
  return address.toLowerCase();
}

/**
 * Convert price to API format using high-precision BigInt arithmetic
 * Divides by 100 and rounds to 3 decimal places
 *
 * @param {string} limitPrice - Price string (0-100, max 1 decimal)
 * @returns {string} Price formatted to 3 decimals (e.g., "99.11" -> "0.991")
 */
function formatPriceForApi(limitPrice) {
  // Parse the price string to avoid floating point errors
  const parts = limitPrice.toString().split('.');
  const integerPart = parts[0] || '0';
  const decimalPart = (parts[1] || '0').padEnd(2, '0'); // Ensure at least 2 decimal places

  // Build integer representation (multiply by 100)
  const fullInteger = integerPart + decimalPart;
  const bigIntValue = BigInt(fullInteger);

  // Divide by 100 and maintain 3 decimal precision
  // bigIntValue represents limitPrice * 100
  // We want (limitPrice / 100) with 3 decimals = (bigIntValue / 100 / 100) with 3 decimals
  // = bigIntValue / 10000 with 3 decimals
  // = (bigIntValue * 1000) / 10000
  const resultTimes1000 = (bigIntValue * 1000n) / 10000n;

  // Convert to string with proper decimal placement
  const resultStr = resultTimes1000.toString().padStart(4, '0');
  const resultInt = resultStr.slice(0, -3) || '0';
  const resultDec = resultStr.slice(-3);

  return resultInt + '.' + resultDec;
}

/**
 * Format price for display (2 decimal places)
 * @param {string|number} price - Price to format
 * @returns {string} Formatted price
 */
function formatPriceForDisplay(price) {
  return parseFloat(price).toFixed(2);
}

/**
 * Format amount for display (4 decimal places)
 * @param {string|number} amount - Amount to format
 * @returns {string} Formatted amount
 */
function formatAmountForDisplay(amount) {
  return parseFloat(amount).toFixed(4);
}

/**
 * Format timestamp to ISO string
 * @param {number} timestamp - Unix timestamp in seconds
 * @returns {string} ISO date string
 */
function formatTimestamp(timestamp) {
  return new Date(timestamp * 1000).toISOString();
}

/**
 * Encode Gnosis Safe signature
 * Format: signer address + signature (without 0x prefixes, then add 0x prefix)
 *
 * @param {string} signer - Signer address
 * @param {string} signature - Raw signature
 * @returns {string} Encoded signature
 */
function encodeGnosisSafeSignature(signer, signature) {
  // Remove '0x' prefix if present
  const cleanSignature = signature.startsWith('0x') ? signature.slice(2) : signature;
  const cleanSigner = signer.toLowerCase().startsWith('0x') ? signer.slice(2) : signer;

  // Gnosis Safe signature format: signer + signature
  return '0x' + cleanSigner.toLowerCase() + cleanSignature;
}

/**
 * Format order side to string
 * @param {number} side - Order side (0 or 1)
 * @returns {string} 'BUY' or 'SELL'
 */
function formatSide(side) {
  return side === 0 ? 'BUY' : 'SELL';
}

/**
 * Format order status to string
 * @param {number} status - Order status
 * @returns {string} Status string
 */
function formatOrderStatus(status) {
  const statusMap = {
    1: 'OPEN',
    2: 'FILLED',
    3: 'CANCELLED',
    6: 'FAILED',
  };
  return statusMap[status] || 'UNKNOWN';
}

/**
 * Truncate string to max length with ellipsis
 * @param {string} str - String to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated string
 */
function truncate(str, maxLength = 50) {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
}

/**
 * Format authorization token (ensure Bearer prefix)
 * @param {string} token - Authorization token
 * @returns {string} Formatted token with Bearer prefix
 */
function formatAuthToken(token) {
  if (!token) return '';
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
}

module.exports = {
  normalizeAddress,
  formatPriceForApi,
  formatPriceForDisplay,
  formatAmountForDisplay,
  formatTimestamp,
  encodeGnosisSafeSignature,
  formatSide,
  formatOrderStatus,
  truncate,
  formatAuthToken,
};
