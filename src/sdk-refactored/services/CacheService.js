/**
 * Cache Service
 * @module services/CacheService
 */

const fs = require('fs/promises');
const path = require('path');
const { CacheError } = require('../utils/errors');
const { CACHE_TTL } = require('../constants');
const Logger = require('../utils/logger');

/**
 * Cache Service for managing file-based cache
 */
class CacheService {
  /**
   * Create cache service instance
   * @param {string} cacheDir - Cache directory path
   * @param {number} ttl - Time to live in milliseconds (default: CACHE_TTL)
   * @param {number} logLevel - Log level
   */
  constructor(cacheDir, ttl = CACHE_TTL, logLevel) {
    this.cacheDir = cacheDir;
    this.ttl = ttl;
    this.logger = new Logger(logLevel, '[CacheService]');
  }

  /**
   * Ensure cache directory exists
   * @private
   */
  async _ensureCacheDir() {
    try {
      await fs.mkdir(this.cacheDir, { recursive: true });
    } catch (error) {
      this.logger.error('Failed to create cache directory:', error.message);
      throw new CacheError('Failed to create cache directory', { originalError: error.message });
    }
  }

  /**
   * Get cache file path
   * @param {string} key - Cache key
   * @returns {string} Cache file path
   * @private
   */
  _getCachePath(key) {
    return path.join(this.cacheDir, `${key}.json`);
  }

  /**
   * Load data from cache
   * @param {string} key - Cache key
   * @returns {Promise<object|null>} Cached data or null if not found/expired
   */
  async get(key) {
    try {
      const cachePath = this._getCachePath(key);
      const content = await fs.readFile(cachePath, 'utf-8');
      const cached = JSON.parse(content);

      // Check if cache is expired
      const age = Date.now() - cached.timestamp;
      if (age < this.ttl) {
        this.logger.debug(`Cache hit: ${key}`);
        return cached.data;
      } else {
        this.logger.debug(`Cache expired: ${key}`);
        return null;
      }
    } catch (error) {
      // Cache not found or read error
      this.logger.debug(`Cache miss: ${key}`);
      return null;
    }
  }

  /**
   * Save data to cache
   * @param {string} key - Cache key
   * @param {object} data - Data to cache
   * @returns {Promise<void>}
   */
  async set(key, data) {
    try {
      await this._ensureCacheDir();

      const cachePath = this._getCachePath(key);
      const cached = {
        timestamp: Date.now(),
        key,
        data,
      };

      await fs.writeFile(cachePath, JSON.stringify(cached, null, 2), 'utf-8');
      this.logger.debug(`Cache saved: ${key}`);
    } catch (error) {
      this.logger.error(`Failed to save cache: ${key}`, error.message);
      throw new CacheError('Failed to save cache', { key, originalError: error.message });
    }
  }

  /**
   * Check if cache exists and is valid
   * @param {string} key - Cache key
   * @returns {Promise<boolean>} True if cache exists and is valid
   */
  async has(key) {
    const data = await this.get(key);
    return data !== null;
  }

  /**
   * Delete cache entry
   * @param {string} key - Cache key
   * @returns {Promise<void>}
   */
  async delete(key) {
    try {
      const cachePath = this._getCachePath(key);
      await fs.unlink(cachePath);
      this.logger.debug(`Cache deleted: ${key}`);
    } catch (error) {
      // Ignore if file doesn't exist
      if (error.code !== 'ENOENT') {
        this.logger.warn(`Failed to delete cache: ${key}`, error.message);
      }
    }
  }

  /**
   * Clear all cache entries
   * @returns {Promise<number>} Number of entries deleted
   */
  async clear() {
    try {
      const files = await fs.readdir(this.cacheDir);
      let count = 0;

      for (const file of files) {
        if (file.endsWith('.json')) {
          await fs.unlink(path.join(this.cacheDir, file));
          count++;
        }
      }

      this.logger.info(`Cleared ${count} cache entries`);
      return count;
    } catch (error) {
      this.logger.error('Failed to clear cache:', error.message);
      throw new CacheError('Failed to clear cache', { originalError: error.message });
    }
  }

  /**
   * List all cache keys
   * @returns {Promise<Array<object>>} List of cache entries with metadata
   */
  async list() {
    try {
      const files = await fs.readdir(this.cacheDir);
      const entries = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          const cachePath = path.join(this.cacheDir, file);
          try {
            const content = await fs.readFile(cachePath, 'utf-8');
            const cached = JSON.parse(content);
            const age = Date.now() - cached.timestamp;

            entries.push({
              key: cached.key,
              timestamp: new Date(cached.timestamp).toISOString(),
              ageMs: age,
              isExpired: age >= this.ttl,
            });
          } catch (error) {
            // Skip invalid cache files
            this.logger.warn(`Invalid cache file: ${file}`);
          }
        }
      }

      return entries;
    } catch (error) {
      this.logger.error('Failed to list cache:', error.message);
      return [];
    }
  }

  /**
   * Cleanup expired cache entries
   * @returns {Promise<number>} Number of entries deleted
   */
  async cleanup() {
    try {
      const entries = await this.list();
      let count = 0;

      for (const entry of entries) {
        if (entry.isExpired) {
          await this.delete(entry.key);
          count++;
        }
      }

      this.logger.info(`Cleaned up ${count} expired cache entries`);
      return count;
    } catch (error) {
      this.logger.error('Failed to cleanup cache:', error.message);
      throw new CacheError('Failed to cleanup cache', { originalError: error.message });
    }
  }
}

module.exports = CacheService;
