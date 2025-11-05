/**
 * Opinion Trade SDK - Refactored
 * @module opinion-trade-sdk
 */

const OpinionTradeClient = require('./client/OpinionTradeClient');

// Export constants
const constants = require('./constants');

// Export error classes
const errors = require('./utils/errors');

// Export utilities (for advanced use cases)
const calculations = require('./utils/calculations');
const formatters = require('./utils/formatters');
const validators = require('./utils/validators');

/**
 * Main SDK exports
 */
module.exports = {
  // Main client class
  OpinionTradeClient,

  // Constants
  ...constants,

  // Error classes
  ...errors,

  // Utilities (optional, for advanced users)
  utils: {
    calculations,
    formatters,
    validators,
  },
};

/**
 * Default export
 */
module.exports.default = OpinionTradeClient;
