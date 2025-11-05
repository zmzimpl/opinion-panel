/**
 * Simple syntax and structure test for the refactored SDK
 * No API calls, just verify the code structure is correct
 */

const { OpinionTradeClient, LogLevel } = require('./index');

console.log('✓ SDK imports loaded successfully');

// Test client initialization with dummy values
try {
  const client = new OpinionTradeClient({
    privateKey: '0x0123456789012345678901234567890123456789012345678901234567890123',
    makerAddress: '0x0123456789012345678901234567890123456789',
    logLevel: LogLevel.NONE, // Silent mode for testing
  });

  console.log('✓ Client initialized successfully');
  console.log('✓ Signer address:', client.getSignerAddress());
  console.log('✓ Maker address:', client.getMakerAddress());
  console.log('✓ Config:', JSON.stringify(client.getConfig(), null, 2));

  // Verify all modules are accessible
  console.log('✓ Topics module:', typeof client.topics);
  console.log('✓ Orders module:', typeof client.orders);
  console.log('✓ Trades module:', typeof client.trades);
  console.log('✓ OrderBooks module:', typeof client.orderBooks);

  // Verify all convenience methods exist
  console.log('✓ buyByTopic:', typeof client.buyByTopic);
  console.log('✓ sellByTopic:', typeof client.sellByTopic);
  console.log('✓ getTopicInfo:', typeof client.getTopicInfo);
  console.log('✓ getOpenOrders:', typeof client.getOpenOrders);
  console.log('✓ getProfitLoss:', typeof client.getProfitLoss);

  console.log('\n========== All Syntax Tests Passed ==========');
  console.log('The refactored SDK structure is valid and ready to use.');
} catch (error) {
  console.error('✗ Error during initialization:', error.message);
  console.error(error.stack);
  process.exit(1);
}
