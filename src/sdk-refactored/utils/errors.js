/**
 * Custom Error Classes for Opinion Trade SDK
 * @module utils/errors
 */

/**
 * Base SDK Error
 */
class OpinionTradeError extends Error {
  constructor(message, code = 'UNKNOWN_ERROR', details = null) {
    super(message);
    this.name = 'OpinionTradeError';
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Configuration Error
 */
class ConfigurationError extends OpinionTradeError {
  constructor(message, details = null) {
    super(message, 'CONFIGURATION_ERROR', details);
    this.name = 'ConfigurationError';
  }
}

/**
 * Validation Error
 */
class ValidationError extends OpinionTradeError {
  constructor(message, details = null) {
    super(message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

/**
 * Network Error
 */
class NetworkError extends OpinionTradeError {
  constructor(message, details = null) {
    super(message, 'NETWORK_ERROR', details);
    this.name = 'NetworkError';
  }
}

/**
 * API Error
 */
class ApiError extends OpinionTradeError {
  constructor(message, errno = 0, errmsg = '', details = null) {
    super(message, 'API_ERROR', details);
    this.name = 'ApiError';
    this.errno = errno;
    this.errmsg = errmsg;
  }
}

/**
 * Signing Error
 */
class SigningError extends OpinionTradeError {
  constructor(message, details = null) {
    super(message, 'SIGNING_ERROR', details);
    this.name = 'SigningError';
  }
}

/**
 * Cache Error
 */
class CacheError extends OpinionTradeError {
  constructor(message, details = null) {
    super(message, 'CACHE_ERROR', details);
    this.name = 'CacheError';
  }
}

/**
 * Order Error
 */
class OrderError extends OpinionTradeError {
  constructor(message, details = null) {
    super(message, 'ORDER_ERROR', details);
    this.name = 'OrderError';
  }
}

module.exports = {
  OpinionTradeError,
  ConfigurationError,
  ValidationError,
  NetworkError,
  ApiError,
  SigningError,
  CacheError,
  OrderError,
};
