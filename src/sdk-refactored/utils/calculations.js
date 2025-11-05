/**
 * Calculation Utilities
 * @module utils/calculations
 */

const { ethers } = require('ethers');
const { COLLATERAL_TOKEN_DECIMAL, Side, VolumeType } = require('../constants');

/**
 * Convert human-readable amount to wei format
 * @param {string|number} amount - The amount to convert
 * @param {number} decimals - Token decimals (default: 18)
 * @returns {string} Amount in wei
 */
function toWei(amount, decimals = COLLATERAL_TOKEN_DECIMAL) {
  try {
    return ethers.parseUnits(amount.toString(), decimals).toString();
  } catch (error) {
    throw new Error(`Failed to convert amount to wei: ${error.message}`);
  }
}

/**
 * Convert wei format to human-readable amount
 * @param {string|bigint} wei - The wei amount
 * @param {number} decimals - Token decimals (default: 18)
 * @returns {string} Human-readable amount
 */
function fromWei(wei, decimals = COLLATERAL_TOKEN_DECIMAL) {
  try {
    return ethers.formatUnits(wei.toString(), decimals);
  } catch (error) {
    throw new Error(`Failed to convert wei to amount: ${error.message}`);
  }
}

/**
 * Generate order salt (timestamp in milliseconds)
 * @returns {string} Salt value
 */
function generateSalt() {
  return Date.now().toString();
}

/**
 * Calculate amount using high-precision BigInt arithmetic
 * Calculates: shares * price / 100 with proper rounding
 *
 * @param {string} shares - Number of shares (can have decimals)
 * @param {string} price - Price value (0-100, can have decimals)
 * @returns {string} Calculated amount with proper precision
 */
function calculateAmountWithBigInt(shares, price) {
  // Parse shares to avoid floating point errors
  const sharesParts = shares.toString().split('.');
  const sharesInt = sharesParts[0] || '0';
  const sharesDec = sharesParts[1] || '';

  // Parse price
  const priceParts = price.toString().split('.');
  const priceInt = priceParts[0] || '0';
  const priceDec = priceParts[1] || '';

  // Calculate max decimal places
  const sharesDecPlaces = sharesDec.length;
  const priceDecPlaces = priceDec.length;
  const totalDecPlaces = sharesDecPlaces + priceDecPlaces;

  // Convert to BigInt by removing decimal points
  const sharesBigInt = BigInt(sharesInt + sharesDec.padEnd(sharesDecPlaces, '0'));
  const priceBigInt = BigInt(priceInt + priceDec.padEnd(priceDecPlaces, '0'));

  // Multiply: shares * price
  const product = sharesBigInt * priceBigInt;

  // Divide by 100 and adjust for decimal places
  // We need to divide by 100 * 10^totalDecPlaces, but keep appropriate precision
  const divisor = BigInt(100) * (10n ** BigInt(totalDecPlaces));

  // To maintain precision, multiply by 10^18 first, then divide
  const resultScaled = (product * (10n ** 18n)) / divisor;

  // Convert back to decimal string with 18 decimal places
  const resultStr = resultScaled.toString().padStart(19, '0');
  const resultInt = resultStr.slice(0, -18) || '0';
  const resultDec = resultStr.slice(-18);

  // Remove trailing zeros from decimal part
  const trimmedDec = resultDec.replace(/0+$/, '');

  if (trimmedDec === '') {
    return resultInt;
  }
  return resultInt + '.' + trimmedDec;
}

/**
 * Calculate makerAmount and takerAmount based on order parameters
 *
 * @param {object} params
 * @param {number} params.side - Order side (0: BUY, 1: SELL)
 * @param {string} params.shares - Number of shares
 * @param {string} params.limitPrice - Limit price (0-100)
 * @param {string} params.volumeType - Volume type ('Shares' or 'Amount')
 * @param {string} params.buyInputVal - Buy input value (amount in currency)
 * @param {boolean} params.isStableCoin - Whether the collateral is stablecoin
 * @returns {object} { makerAmount, takerAmount }
 */
function calculateOrderAmounts(params) {
  const { side, shares, limitPrice, volumeType, buyInputVal, isStableCoin } = params;

  // Convert price: if not stablecoin, multiply by 100
  const price = isStableCoin ? limitPrice : String(100 * Number(limitPrice));

  let amount;

  // Calculate amount based on volume type
  if (volumeType === VolumeType.SHARES) {
    // Calculate amount from shares and price using BigInt for precision
    // amount = shares * price / 100
    amount = calculateAmountWithBigInt(shares, price);
  } else {
    // Use the buyInputVal directly
    amount = buyInputVal;
  }

  let makerAmount, takerAmount;

  // Side 0 = BUY, Side 1 = SELL
  if (side === Side.BUY) {
    // BUY: maker provides amount, taker provides shares
    makerAmount = toWei(amount);
    takerAmount = toWei(shares);
  } else {
    // SELL: maker provides shares, taker provides amount
    makerAmount = toWei(shares);
    takerAmount = toWei(amount);
  }

  return {
    makerAmount,
    takerAmount,
  };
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
function calculateProfitLoss(trades) {
  let totalInflow = 0; // Total inflow (cost of buying)
  let totalOutflow = 0; // Total outflow (revenue from selling)
  let totalFees = 0; // Total fees

  const details = {
    split: { count: 0, amount: 0 },
    buy: { count: 0, amount: 0 },
    merge: { count: 0, amount: 0 },
    sell: { count: 0, amount: 0 },
  };

  let successCount = 0;
  let failedCount = 0;

  trades.forEach((trade) => {
    // Only count successful trades (status=2)
    // status=6 is failed trades, don't count
    if (trade.status !== 2) {
      failedCount++;
      return; // Skip non-successful trades
    }

    successCount++;

    const shares = parseFloat(trade.shares || 0);
    const lastPrice = parseFloat(trade.lastPrice || 0);
    const side = trade.side;

    // Calculate fee (fee field is in wei, need to divide by 1e18)
    const fee = parseFloat(trade.fee || 0) / 1e18;
    totalFees += fee;

    if (side === 'Split') {
      // Split: Buy at 0.5 price
      const amount = shares * 0.5;
      totalInflow += amount;
      details.split.count++;
      details.split.amount += amount;
    } else if (side === 'Buy') {
      // Buy: Buy at lastPrice
      const amount = shares * lastPrice;
      totalInflow += amount;
      details.buy.count++;
      details.buy.amount += amount;
    } else if (side === 'Merge') {
      // Merge: Sell at 0.5 price
      const amount = shares * 0.5;
      totalOutflow += amount;
      details.merge.count++;
      details.merge.amount += amount;
    } else if (side === 'Sell') {
      // Sell: Sell at lastPrice
      const amount = shares * lastPrice;
      totalOutflow += amount;
      details.sell.count++;
      details.sell.amount += amount;
    }
  });

  const profitLoss = totalOutflow - totalInflow - totalFees;

  return {
    totalInflow, // Total cost
    totalOutflow, // Total revenue
    totalFees, // Total fees
    profitLoss, // Profit/Loss (positive=profit, negative=loss)
    details, // Details by type
    tradeCount: trades.length, // Total trade count
    successCount, // Successful trade count
    failedCount, // Failed trade count
  };
}

/**
 * Get current timestamp in seconds
 * @returns {number} Current Unix timestamp
 */
function getCurrentTimestamp() {
  return Math.round(Date.now() / 1000);
}

module.exports = {
  toWei,
  fromWei,
  generateSalt,
  calculateAmountWithBigInt,
  calculateOrderAmounts,
  calculateProfitLoss,
  getCurrentTimestamp,
};
