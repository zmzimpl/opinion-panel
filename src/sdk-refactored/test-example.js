/**
 * Example test file for the refactored SDK
 * This is a simple example to demonstrate usage
 */

require('dotenv').config();
const { OpinionTradeClient, LogLevel } = require('./index');

async function main() {
  // Initialize SDK
  const client = new OpinionTradeClient({
    privateKey: process.env.PRIVATE_KEY,
    makerAddress: process.env.MAKER_ADDRESS,
    authorizationToken: process.env.AUTHORIZATION_TOKEN,
    logLevel: LogLevel.INFO,
  });

  console.log('\n========== SDK Information ==========');
  console.log('Signer Address:', client.getSignerAddress());
  console.log('Maker Address:', client.getMakerAddress());
  console.log('Configuration:', client.getConfig());

  try {
    // Test 1: Get topic information
    console.log('\n========== Test 1: Get Topic Info ==========');
    const topicId = 789;
    const topicInfo = await client.getTopicInfo(topicId);
    console.log('Topic ID:', topicInfo.topicId);
    console.log('Title:', topicInfo.title);
    console.log('YES Token:', topicInfo.yesToken);
    console.log('NO Token:', topicInfo.noToken);
    console.log('YES Price:', topicInfo.yesPrice);
    console.log('NO Price:', topicInfo.noPrice);

    // Test 2: Get order book
    console.log('\n========== Test 2: Get Order Book ==========');
    const orderBooks = await client.orderBooks.getBothOrderBooks(topicId);
    console.log('YES Order Book - Bids:', orderBooks.YES.bids.slice(0, 3));
    console.log('YES Order Book - Asks:', orderBooks.YES.asks.slice(0, 3));
    console.log('NO Order Book - Bids:', orderBooks.NO.bids.slice(0, 3));
    console.log('NO Order Book - Asks:', orderBooks.NO.asks.slice(0, 3));

    // Test 3: Get open orders
    console.log('\n========== Test 3: Get Open Orders ==========');
    const openOrders = await client.getOpenOrders({ topicId });
    console.log('Total open orders:', openOrders.total);
    console.log('Showing:', openOrders.list.length);

    // Test 4: Get trade history
    console.log('\n========== Test 4: Get Trade Summary ==========');
    const summary = await client.trades.getTradeSummary({ topicId });
    console.log('Total trades:', summary.totalTrades);
    console.log('Successful:', summary.successfulTrades);
    console.log('Failed:', summary.failedTrades);
    console.log('Buy trades:', summary.buyTrades);
    console.log('Sell trades:', summary.sellTrades);

    // Test 5: Calculate profit/loss
    console.log('\n========== Test 5: Calculate P/L ==========');
    const profitLoss = await client.getProfitLoss({ topicId });
    console.log('Total Inflow (Cost):', profitLoss.totalInflow.toFixed(4), 'USDT');
    console.log('Total Outflow (Revenue):', profitLoss.totalOutflow.toFixed(4), 'USDT');
    console.log('Total Fees:', profitLoss.totalFees.toFixed(4), 'USDT');
    console.log('Profit/Loss:', profitLoss.profitLoss.toFixed(4), 'USDT');

    console.log('\n========== All Tests Completed ==========');
  } catch (error) {
    console.error('\n========== Error ==========');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
    if (error.details) {
      console.error('Error details:', error.details);
    }
    process.exit(1);
  }
}

// Run the example
if (require.main === module) {
  main().catch((error) => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

module.exports = main;
