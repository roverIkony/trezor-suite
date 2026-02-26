import type { Page } from '@playwright/test';

type SwapHistoryItem = {
    exchange: string;
    orderId: string;
    date: string;
    status: string;
    send: string;
    sendSymbol: string;
    sendAddress: string;
    sendStringAmount: string;
    receive: string;
    receiveAddress: string;
    receiveStringAmount: string;
    statusUrl: string;
};

export class IndexedDbFixture {
    constructor(private page: Page) {}

    async reset() {
        await this.page.evaluate(
            () =>
                new Promise<void>((resolve, reject) => {
                    const request = indexedDB.deleteDatabase('trezor-suite');

                    request.onsuccess = () => {
                        resolve();
                    };

                    request.onerror = () => {
                        reject('Error resetting database');
                    };
                }),
        );
    }

    async insertSwapHistory(trades: SwapHistoryItem[]) {
        await this.page.evaluate(async inputTrades => {
            const requestToPromise = <T>(request: IDBRequest<T>) =>
                new Promise<T>((resolve, reject) => {
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error);
                });

            const transactionDone = (transaction: IDBTransaction) =>
                new Promise<void>((resolve, reject) => {
                    transaction.oncomplete = () => resolve();
                    transaction.onerror = () => reject(transaction.error);
                    transaction.onabort = () => reject(transaction.error);
                });

            const db = await requestToPromise(indexedDB.open('trezor-suite'));

            const accountsTx = db.transaction('accounts', 'readonly');
            const accounts = await requestToPromise(accountsTx.objectStore('accounts').getAll());
            const accountKeyBySymbol = new Map(
                (accounts as Array<{ key: string; symbol: string }>).map(account => [
                    account.symbol,
                    account.key,
                ]),
            );

            const writeTx = db.transaction('tradingTrades', 'readwrite');
            const tradesStore = writeTx.objectStore('tradingTrades');

            for (const trade of inputTrades) {
                tradesStore.add({
                    tradeType: 'exchange',
                    key: trade.orderId,
                    date: trade.date,
                    sendAccountKey: accountKeyBySymbol.get(trade.sendSymbol)!,
                    data: {
                        exchange: trade.exchange,
                        orderId: trade.orderId,
                        status: trade.status,
                        send: trade.send,
                        sendAddress: trade.sendAddress,
                        sendStringAmount: trade.sendStringAmount,
                        receive: trade.receive,
                        receiveAddress: trade.receiveAddress,
                        receiveStringAmount: trade.receiveStringAmount,
                        statusUrl: trade.statusUrl,
                    },
                });
            }

            await transactionDone(writeTx);
            db.close();
        }, trades);
    }
}
