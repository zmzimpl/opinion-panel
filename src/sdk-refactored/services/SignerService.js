/**
 * Signer Service
 * @module services/SignerService
 */

const { ethers } = require('ethers');
const { EIP712_DOMAIN, EIP712_TYPES, SignatureType, ZERO_ADDRESS } = require('../constants');
const { SigningError } = require('../utils/errors');
const { generateSalt } = require('../utils/calculations');
const { normalizeAddress } = require('../utils/formatters');
const Logger = require('../utils/logger');

/**
 * Signer Service for EIP-712 signing
 */
class SignerService {
  /**
   * Create signer service instance
   * @param {string} privateKey - Private key
   * @param {number} logLevel - Log level
   */
  constructor(privateKey, logLevel) {
    try {
      this.wallet = new ethers.Wallet(privateKey);
      this.signerAddress = this.wallet.address;
      this.logger = new Logger(logLevel, '[SignerService]');
    } catch (error) {
      throw new SigningError('Failed to create wallet from private key', {
        originalError: error.message,
      });
    }
  }

  /**
   * Get signer address
   * @returns {string} Signer address
   */
  getSignerAddress() {
    return this.signerAddress;
  }

  /**
   * Create an order object for signing
   * @param {object} params
   * @param {string} params.maker - Maker address (Gnosis Safe address)
   * @param {string} params.signer - Signer address (Owner of Gnosis Safe)
   * @param {string} params.tokenId - Token ID (YES or NO position)
   * @param {string} params.makerAmount - Maker amount in wei
   * @param {string} params.takerAmount - Taker amount in wei
   * @param {number} params.side - Order side (0: BUY, 1: SELL)
   * @param {string} [params.expiration='0'] - Expiration timestamp
   * @param {string} [params.feeRateBps='0'] - Fee rate in bps
   * @returns {object} Order object ready for signing
   */
  createOrder(params) {
    const {
      maker,
      signer,
      tokenId,
      makerAmount,
      takerAmount,
      side,
      expiration = '0',
      feeRateBps = '0',
    } = params;

    // Generate salt (timestamp in milliseconds)
    const salt = generateSalt();

    // Create order object matching the EIP-712 structure
    const order = {
      salt,
      maker: normalizeAddress(maker),
      signer: normalizeAddress(signer),
      taker: ZERO_ADDRESS,
      tokenId,
      makerAmount,
      takerAmount,
      expiration,
      nonce: '0',
      feeRateBps,
      side,
      signatureType: SignatureType.POLY_GNOSIS_SAFE,
    };

    return order;
  }

  /**
   * Sign an order using EIP-712
   * @param {object} order - Order object to sign
   * @returns {Promise<object>} Signed order with signature
   */
  async signOrder(order) {
    try {
      this.logger.debug('Signing order:', JSON.stringify(order, null, 2));

      // Sign the typed data using EIP-712
      const signature = await this.wallet.signTypedData(
        EIP712_DOMAIN,
        { Order: EIP712_TYPES.Order },
        order
      );

      this.logger.debug('Signature:', signature);

      // Return the order with the raw signature
      // API expects raw 65-byte ECDSA signature
      return {
        ...order,
        signature,
      };
    } catch (error) {
      this.logger.error('Failed to sign order:', error.message);
      throw new SigningError('Failed to sign order', { originalError: error.message });
    }
  }

  /**
   * Build and sign a complete order
   * @param {object} orderParams - Order parameters
   * @returns {Promise<object>} Signed order object
   */
  async buildSignedOrder(orderParams) {
    try {
      // Create the order structure
      const order = this.createOrder(orderParams);

      // Sign the order
      const signedOrder = await this.signOrder(order);

      return signedOrder;
    } catch (error) {
      this.logger.error('Failed to build signed order:', error.message);
      throw error;
    }
  }

  /**
   * Verify a signature
   * @param {object} order - Order object
   * @param {string} signature - Signature to verify
   * @returns {Promise<boolean>} True if signature is valid
   */
  async verifySignature(order, signature) {
    try {
      const recoveredAddress = ethers.verifyTypedData(
        EIP712_DOMAIN,
        { Order: EIP712_TYPES.Order },
        order,
        signature
      );

      return recoveredAddress.toLowerCase() === this.signerAddress.toLowerCase();
    } catch (error) {
      this.logger.error('Failed to verify signature:', error.message);
      return false;
    }
  }
}

module.exports = SignerService;
