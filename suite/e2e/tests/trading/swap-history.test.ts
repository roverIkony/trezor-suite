import { expect, test } from '../../support/fixtures';

// ---------------------------------------------------------------------------
// Mock trade data
// Each trade represents a different exchange provider, asset pair, and status
// so that the history list renders all three status badges (Success / Rejected / Pending).
//
// `sendSymbol` is the network symbol (as stored in the `accounts` IndexedDB store)
// corresponding to the Invity `send` crypto ID. It is used to look up the
// correct `sendAccountKey` when seeding trades into IndexedDB.
// ---------------------------------------------------------------------------

// Successful swap: Ethereum → Bitcoin via Changelly
const MOCK_TRADE = {
    exchange: 'changelly',
    orderId: '1017bde774cfdf577ace',
    date: '2025-12-17T15:16:41.156Z',
    status: 'SUCCESS',
    send: 'ethereum',
    sendSymbol: 'eth',
    sendAddress: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
    sendStringAmount: '0.5',
    receive: 'bitcoin',
    receiveAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    receiveStringAmount: '0.00265848',
    statusUrl: 'https://changelly.io/transaction/1017bde774cfdf577ace',
} as const;

// Failed swap: Litecoin → Ethereum via ChangeNow
const MOCK_FAILED_TRADE = {
    exchange: 'changenow',
    orderId: 'f4a2c1e9b3d07e5f6a8b',
    date: '2025-12-16T08:30:00.000Z',
    status: 'ERROR',
    send: 'litecoin',
    sendSymbol: 'ltc',
    sendAddress: 'LcDpKhDmqCWigwRMBFcgVPbNfzjmCVWHPb',
    sendStringAmount: '12',
    receive: 'ethereum',
    receiveAddress: '0x8Ba1f109551bD432803012645Ac136ddd64DBA72',
    receiveStringAmount: '0',
    statusUrl: 'https://changenow.io/exchange/txs/f4a2c1e9b3d07e5f6a8b',
} as const;

// Pending swap: Bitcoin → Litecoin via SideShift
const MOCK_PENDING_TRADE = {
    exchange: 'sideshift',
    orderId: 'a3c5e7f9b1d2e4f60789',
    date: '2025-12-15T12:00:00.000Z',
    status: 'CONFIRMING',
    send: 'bitcoin',
    sendSymbol: 'btc',
    sendAddress: '3FZbgi29cpjq2GjdwV8eyHuJJnkLtktZc5',
    sendStringAmount: '0.00050000',
    receive: 'litecoin',
    receiveAddress: 'LcDpKhDmqCWigwRMBFcgVPbNfzjmCVWHPb',
    receiveStringAmount: '0.35',
    statusUrl: 'https://sideshift.ai/orders/a3c5e7f9b1d2e4f60789',
} as const;

// ---------------------------------------------------------------------------
// IndexedDB seeding helper
// ---------------------------------------------------------------------------

const MOCK_TRADES = [MOCK_TRADE, MOCK_FAILED_TRADE, MOCK_PENDING_TRADE];

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Trading - Swap history', { tag: ['@webOnly', '@T3T1', '@T3W1'] }, () => {
    test.use({ deviceSetup: { mnemonic: 'mnemonic_academic' } });

    test.beforeEach(async ({ page, onboardingPage, settingsPage, indexedDb }) => {
        await onboardingPage.completeOnboarding();
        // Enable ETH and LTC so their accounts are discovered before seeding trades.
        await settingsPage.changeNetworks({ enableNetworks: ['eth', 'ltc'] });
        await indexedDb.insertSwapHistory(MOCK_TRADES);
        // Reload so the app picks up the injected trades from IndexedDB into Redux.
        await page.reload();
    });

    test('View swap order history details', async ({ page, walletPage }) => {
        await test.step('Navigate to swap/exchange trading section', async () => {
            // openSwapTrading sets activeSection === 'exchange', which is required for
            // exchange trades to appear in TradingTransactionsList.
            await walletPage.openSwapTrading({ symbol: 'btc' });
        });

        await test.step('Open trading transactions history', async () => {
            const transactionsButton = page.getByTestId(
                '@trading/menu/wallet-trading-transactions',
            );
            await expect(transactionsButton).toBeVisible();
            await transactionsButton.click();
        });

        await test.step('Verify trade appears in history list', async () => {
            await expect(page.getByTestId('@trading/transactions/heading')).toContainText(
                'Trade history',
            );
            await expect(page.getByTestId('@trading/form/info/provider').first()).toContainText(
                MOCK_TRADE.exchange,
                { ignoreCase: true },
            );
            await expect(
                page.getByTestId('@trading/transaction-id').filter({ hasText: MOCK_TRADE.orderId }),
            ).toBeVisible();
            await expect(
                page
                    .getByTestId('@trading/transaction-id')
                    .filter({ hasText: MOCK_FAILED_TRADE.orderId }),
            ).toBeVisible();
            await expect(
                page
                    .getByTestId('@trading/transaction-id')
                    .filter({ hasText: MOCK_PENDING_TRADE.orderId }),
            ).toBeVisible();
            await expect(
                page.getByTestId('@trading/transactions/status').filter({ hasText: 'Rejected' }),
            ).toBeVisible();
            await expect(
                page.getByTestId('@trading/transactions/status').filter({ hasText: 'Pending' }),
            ).toBeVisible();
        });

        await test.step('Click on trade to view details', async () => {
            // MOCK_TRADE is the most recent (2025-12-17), so it appears first in the list.
            const viewDetailsButton = page.getByRole('button', { name: 'View details' }).first();
            await expect(viewDetailsButton).toBeVisible();
            await viewDetailsButton.click();
        });

        await test.step('Verify order detail page is displayed', async () => {
            await expect(page.getByTestId('@trading/transaction/detail')).toBeVisible();
            await expect(page.getByTestId('@trading/transaction/detail/status')).toBeVisible();
        });
    });
});
