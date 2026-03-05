/**
 * Decode a serialized Solana transaction (same hex format as solanaSignTransaction payload.serializedTx).
 *
 * Usage:
 *   yarn workspace @trezor/connect g:tsx scripts/decode-solana-tx.ts <hex>
 *   yarn workspace @trezor/connect g:tsx scripts/decode-solana-tx.ts   # uses HEX below
 *
 * Hex can be:
 *   - Full serialized transaction (when payload.serialize === true)
 *   - Message bytes only (when payload.serialize === false)
 */
/* eslint-disable no-console */

import {
    decompileTransactionMessage,
    getBase16Encoder,
    getCompiledTransactionMessageDecoder,
    getTransactionDecoder,
} from '@solana/kit';
import {
    COMPUTE_BUDGET_PROGRAM_ADDRESS,
    ComputeBudgetInstruction,
    identifyComputeBudgetInstruction,
    parseSetComputeUnitLimitInstruction,
    parseSetComputeUnitPriceInstruction,
} from '@solana-program/compute-budget';
import {
    SYSTEM_PROGRAM_ADDRESS,
    SystemInstruction,
    identifySystemInstruction,
    parseCreateAccountInstruction,
    parseTransferSolInstruction,
} from '@solana-program/system';
import {
    TOKEN_PROGRAM_ADDRESS,
    TokenInstruction,
    identifyTokenInstruction,
    parseTransferCheckedInstruction,
} from '@solana-program/token';

type NativeSolTransfer = { destination: string; lamports: string };
type TokenTransfer = { mint: string; destination: string; amount: string; decimals: number };

function getMessageBytes(hex: string): { messageBytes: Uint8Array; hasSignatures: boolean } {
    const normalized = hex.startsWith('0x') ? hex.slice(2) : hex;
    const bytes = getBase16Encoder().encode(normalized);

    try {
        const transaction = getTransactionDecoder().decode(bytes);

        return {
            messageBytes: new Uint8Array(transaction.messageBytes),
            hasSignatures: true,
        };
    } catch {
        return { messageBytes: new Uint8Array(bytes), hasSignatures: false };
    }
}

export const decodeDebugSolanaTx = (hex: string) => {
    if (!hex || !/^(0x)?[0-9a-fA-F]+$/.test(hex)) {
        console.error('Usage: g:tsx scripts/decode-solana-tx.ts <hex>');
        console.error(
            '  Hex = serialized transaction (full) or message bytes only (same as solanaSignTransaction serializedTx).',
        );
        process.exit(1);
    }

    const { messageBytes, hasSignatures } = getMessageBytes(hex);
    console.log('Input: %s\n', hasSignatures ? 'full transaction' : 'message only');

    const compiledMessage = getCompiledTransactionMessageDecoder().decode(messageBytes);
    const msgWithVersion = compiledMessage as {
        version?: number;
        staticAccountKeys?: Uint8Array[];
    };

    if (hasSignatures) {
        const bytes = getBase16Encoder().encode(hex.startsWith('0x') ? hex.slice(2) : hex);
        const transaction = getTransactionDecoder().decode(bytes);
        console.log('Signatures:', Object.keys(transaction.signatures).length);
        for (const [pubkey, sig] of Object.entries(transaction.signatures)) {
            const sigBytes = sig != null ? (sig as Uint8Array) : new Uint8Array(0);
            console.log('  ', pubkey, '->', Buffer.from(sigBytes).toString('hex'));
        }
        console.log();
    }

    console.log('Message version:', msgWithVersion.version ?? 'legacy');
    console.log(
        'Header:',
        'numSignerAccounts',
        compiledMessage.header.numSignerAccounts,
        'numReadonlySignerAccounts',
        compiledMessage.header.numReadonlySignerAccounts,
        'numReadonlyNonSignerAccounts',
        compiledMessage.header.numReadonlyNonSignerAccounts,
    );

    const accountKeys = msgWithVersion.staticAccountKeys;
    if (accountKeys?.length) {
        console.log('\nStatic account keys:', accountKeys.length);
        accountKeys.forEach((key, i) => {
            const keyHex = Buffer.from(key as Uint8Array).toString('hex');
            console.log(`  [${i}] ${keyHex}`);
        });
    }

    const message = decompileTransactionMessage(compiledMessage);
    console.log('\nFee payer:', message.feePayer?.toString());
    console.log('Instructions:', message.instructions.length);

    const nativeSolTransfers: NativeSolTransfer[] = [];
    const tokenTransfers: TokenTransfer[] = [];

    for (let i = 0; i < message.instructions.length; i++) {
        const ix = message.instructions[i];
        console.log(`\n--- Instruction ${i} ---`);
        console.log('  Program:', ix.programAddress);

        if (ix.programAddress === COMPUTE_BUDGET_PROGRAM_ADDRESS && ix.data) {
            const data = ix.data as Uint8Array;
            const type = identifyComputeBudgetInstruction({ data });
            if (type === ComputeBudgetInstruction.SetComputeUnitPrice) {
                const parsed = parseSetComputeUnitPriceInstruction({
                    data,
                    programAddress: COMPUTE_BUDGET_PROGRAM_ADDRESS,
                });
                console.log(
                    '  SetComputeUnitPrice: microLamports =',
                    parsed.data.microLamports.toString(),
                );
            }
            if (type === ComputeBudgetInstruction.SetComputeUnitLimit) {
                const parsed = parseSetComputeUnitLimitInstruction({
                    data,
                    programAddress: COMPUTE_BUDGET_PROGRAM_ADDRESS,
                });
                console.log('  SetComputeUnitLimit: units =', parsed.data.units.toString());
            }
        }

        if (ix.programAddress === SYSTEM_PROGRAM_ADDRESS && ix.data && ix.accounts) {
            const instructionSafe = {
                ...ix,
                data: ix.data as Uint8Array,
                accounts: ix.accounts,
            };
            const type = identifySystemInstruction(instructionSafe);
            if (type === SystemInstruction.TransferSol) {
                const parsed = parseTransferSolInstruction(instructionSafe);
                const lamports = parsed.data.amount.toString();
                console.log('  Native SOL transfer (TransferSol):');
                console.log('    destination:', parsed.accounts.destination.address);
                console.log('    amount (lamports):', lamports);
                nativeSolTransfers.push({
                    destination: parsed.accounts.destination.address,
                    lamports,
                });
            } else if (type === SystemInstruction.CreateAccount) {
                const parsed = parseCreateAccountInstruction(instructionSafe);
                console.log('  CreateAccount:');
                console.log('    newAccount:', parsed.accounts.newAccount.address);
                console.log('    lamports:', parsed.data.lamports.toString());
            }
        }

        if (ix.programAddress === TOKEN_PROGRAM_ADDRESS && ix.data && ix.accounts) {
            const instructionSafe = {
                ...ix,
                data: ix.data as Uint8Array,
                accounts: ix.accounts,
            };
            const type = identifyTokenInstruction(instructionSafe);
            if (type === TokenInstruction.TransferChecked) {
                const parsed = parseTransferCheckedInstruction(instructionSafe);
                console.log('  Token transfer (TransferChecked):');
                console.log('    source:', parsed.accounts.source.address);
                console.log('    destination:', parsed.accounts.destination.address);
                console.log('    mint:', parsed.accounts.mint.address);
                console.log('    amount:', parsed.data.amount.toString());
                console.log('    decimals:', parsed.data.decimals);
                tokenTransfers.push({
                    mint: parsed.accounts.mint.address,
                    destination: parsed.accounts.destination.address,
                    amount: parsed.data.amount.toString(),
                    decimals: parsed.data.decimals,
                });
            }
        }

        if (ix.accounts?.length) {
            console.log('  Accounts:', ix.accounts.length);
            ix.accounts.forEach((acc, j) => console.log(`    [${j}]`, acc.address));
        }
    }

    const lifetime = message.lifetimeConstraint;
    if (lifetime && 'blockhash' in lifetime) {
        console.log('\nBlockhash lifetime:', lifetime.blockhash);
        console.log('Last valid block height:', lifetime.lastValidBlockHeight?.toString());
    }

    console.log('\n=== Summary ===');
    if (nativeSolTransfers.length > 0) {
        console.log('Native SOL transfer(s):');
        nativeSolTransfers.forEach((t, i) => {
            console.log(`  ${i + 1}. ${t.lamports} lamports -> ${t.destination}`);
        });
    }
    if (tokenTransfers.length > 0) {
        console.log('Token transfer(s):');
        tokenTransfers.forEach((t, i) => {
            console.log(
                `  ${i + 1}. amount ${t.amount} (${t.decimals} decimals) -> ${t.destination} (mint: ${t.mint})`,
            );
        });
    }
    if (nativeSolTransfers.length === 0 && tokenTransfers.length === 0) {
        console.log('No native SOL or token transfers in this transaction.');
    }
};
