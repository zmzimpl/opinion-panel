/**
 * Opinion Trade SDK Constants
 * @module constants
 */

// Chain configuration
const CHAIN_ID = 56; // BSC
const CHAIN_NAME = 'BSC';

// Contract addresses
const EXCHANGE_ADDRESS = '0x5F45344126D6488025B0b84A3A8189F2487a7246';
const COLLATERAL_TOKEN_ADDRESS = '0x55d398326f99059fF775485246999027B3197955'; // USDT
const NFT_CONTRACT_ADDRESS = '0xad1a38cec043e70e83a3ec30443db285ed10d774'; // ERC-1155

// Token configuration
const COLLATERAL_TOKEN_DECIMAL = 18;
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

// API configuration
const API_BASE_URL = 'https://proxy.opinion.trade:8443/api/bsc/api';
const API_ENDPOINTS = {
  SUBMIT_ORDER: '/v2/order',
  QUERY_ORDERS: '/v2/order',
  QUERY_TRADES: '/v2/trade',
  CANCEL_ORDER: '/v1/order/cancel/order',
  TOPIC_INFO: '/v2/topic',
  ORDER_BOOK: '/v2/order/market/depth',
};

// HTTP configuration
const DEFAULT_TIMEOUT = 30000; // 30 seconds
const MAX_CONTENT_LENGTH = 10 * 1024 * 1024; // 10MB
const DEFAULT_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

// EIP-712 Domain
const EIP712_DOMAIN = {
  name: 'OPINION CTF Exchange',
  version: '1',
  chainId: CHAIN_ID.toString(),
  verifyingContract: EXCHANGE_ADDRESS.toLowerCase(),
};

// EIP-712 Types
const EIP712_TYPES = {
  Order: [
    { name: 'salt', type: 'uint256' },
    { name: 'maker', type: 'address' },
    { name: 'signer', type: 'address' },
    { name: 'taker', type: 'address' },
    { name: 'tokenId', type: 'uint256' },
    { name: 'makerAmount', type: 'uint256' },
    { name: 'takerAmount', type: 'uint256' },
    { name: 'expiration', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
    { name: 'feeRateBps', type: 'uint256' },
    { name: 'side', type: 'uint8' },
    { name: 'signatureType', type: 'uint8' },
  ],
};

// Order side
const Side = {
  BUY: 0,
  SELL: 1,
};

// Signature type
const SignatureType = {
  POLY_GNOSIS_SAFE: 2,
};

// Market type
const MarketType = {
  MARKET: 'Market',
  LIMIT: 'Limit',
};

// Trading method for API
const TradingMethod = {
  MARKET: 1,
  LIMIT: 2,
};

// Volume type
const VolumeType = {
  SHARES: 'Shares',
  AMOUNT: 'Amount',
};

// Yes/No position
const YesOrNo = {
  YES: 1,
  NO: 2,
};

// Order query types
const OrderQueryType = {
  OPEN: 1, // 未完成订单
  CLOSED: 2, // 已完成/取消订单
};

// Order status
const OrderStatus = {
  OPEN: 1, // 未完成
  FILLED: 2, // 已完成
  CANCELLED: 3, // 已取消
  FAILED: 6, // 失败
};

// Trade types (历史成交类型)
const TradeType = {
  SPLIT: 'Split', // 拆分：以0.5价格买入
  BUY: 'Buy', // 买入：按lastPrice买入
  SELL: 'Sell', // 卖出：按lastPrice卖出
  MERGE: 'Merge', // 合并：以0.5价格卖出
};

// Cache configuration
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
const CACHE_DIR = '.cache/topics';

// Log levels
const LogLevel = {
  NONE: 0,
  ERROR: 1,
  WARN: 2,
  INFO: 3,
  DEBUG: 4,
};

module.exports = {
  // Chain
  CHAIN_ID,
  CHAIN_NAME,

  // Contracts
  EXCHANGE_ADDRESS,
  COLLATERAL_TOKEN_ADDRESS,
  NFT_CONTRACT_ADDRESS,
  COLLATERAL_TOKEN_DECIMAL,
  ZERO_ADDRESS,

  // API
  API_BASE_URL,
  API_ENDPOINTS,

  // HTTP
  DEFAULT_TIMEOUT,
  MAX_CONTENT_LENGTH,
  DEFAULT_USER_AGENT,

  // EIP-712
  EIP712_DOMAIN,
  EIP712_TYPES,

  // Enums
  Side,
  SignatureType,
  MarketType,
  TradingMethod,
  VolumeType,
  YesOrNo,
  OrderQueryType,
  OrderStatus,
  TradeType,

  // Cache
  CACHE_TTL,
  CACHE_DIR,

  // Logging
  LogLevel,
};
