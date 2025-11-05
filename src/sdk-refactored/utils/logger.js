/**
 * Logger Utility
 * @module utils/logger
 */

const { LogLevel } = require('../constants');

/**
 * Logger class for SDK logging
 */
class Logger {
  /**
   * @param {number} level - Log level (default: LogLevel.INFO)
   * @param {string} prefix - Log prefix (default: '[OpinionTradeSDK]')
   */
  constructor(level = LogLevel.INFO, prefix = '[OpinionTradeSDK]') {
    this.level = level;
    this.prefix = prefix;
  }

  /**
   * Set log level
   * @param {number} level - Log level
   */
  setLevel(level) {
    this.level = level;
  }

  /**
   * Log error message
   * @param {...any} args - Arguments to log
   */
  error(...args) {
    if (this.level >= LogLevel.ERROR) {
      console.error(this.prefix, ...args);
    }
  }

  /**
   * Log warning message
   * @param {...any} args - Arguments to log
   */
  warn(...args) {
    if (this.level >= LogLevel.WARN) {
      console.warn(this.prefix, ...args);
    }
  }

  /**
   * Log info message
   * @param {...any} args - Arguments to log
   */
  info(...args) {
    if (this.level >= LogLevel.INFO) {
      console.log(this.prefix, ...args);
    }
  }

  /**
   * Log debug message
   * @param {...any} args - Arguments to log
   */
  debug(...args) {
    if (this.level >= LogLevel.DEBUG) {
      console.log(this.prefix, '[DEBUG]', ...args);
    }
  }
}

module.exports = Logger;
