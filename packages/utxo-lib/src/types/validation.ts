// Runtime type validation utilities using @sinclair/typebox.
// Replaces the typeforce library.
// upstream: https://github.com/bitcoinjs/bitcoinjs-lib/blob/master/ts_src/types.ts

import { Kind, TSchema, Type, TypeRegistry } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';

// ---------------------------------------------------------------------------
// Custom typebox types
// ---------------------------------------------------------------------------

/** TBufferN – validates `value instanceof Buffer && value.length === n` */
interface TBufferN extends TSchema {
    [Kind]: 'BufferN';
    static: Buffer;
    type: 'BufferN';
    length: number;
}

TypeRegistry.Set<TBufferN>(
    'BufferN',
    (schema, value) => Buffer.isBuffer(value) && value.length === schema.length,
);

function BufferNSchema(length: number): TBufferN {
    return { [Kind]: 'BufferN', type: 'BufferN', length } as TBufferN;
}

/** TBufferAny – validates `value instanceof Buffer` (any length) */
interface TBufferAny extends TSchema {
    [Kind]: 'BufferAny';
    static: Buffer;
    type: 'BufferAny';
}

TypeRegistry.Set<TBufferAny>('BufferAny', (_schema, value) => Buffer.isBuffer(value));

const BufferSchema: TBufferAny = { [Kind]: 'BufferAny', type: 'BufferAny' } as TBufferAny;

/** THex – validates hex-encoded string */
interface THex extends TSchema {
    [Kind]: 'Hex';
    static: string;
    type: 'Hex';
}

TypeRegistry.Set<THex>(
    'Hex',
    (_schema, value) => typeof value === 'string' && /^([0-9a-f]{2})+$/i.test(value),
);

const HexSchema: THex = { [Kind]: 'Hex', type: 'Hex' } as THex;

// ---------------------------------------------------------------------------
// Integer schemas with range constraints
// ---------------------------------------------------------------------------

const UInt8 = Type.Integer({ minimum: 0, maximum: 0xff });
const UInt16 = Type.Integer({ minimum: 0, maximum: 0xffff });
const UInt32 = Type.Integer({ minimum: 0, maximum: 0xffffffff });
const UInt53 = Type.Integer({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER });

// ---------------------------------------------------------------------------
// Domain-specific constants
// ---------------------------------------------------------------------------

const SATOSHI_MAX = 21 * 1e14;

const Buffer256bit = BufferNSchema(32);
const Hash160bit = BufferNSchema(20);
const Hash256bit = BufferNSchema(32);

// ---------------------------------------------------------------------------
// Assertion & checking utilities
// ---------------------------------------------------------------------------

/** Format a value for use in error messages. Handles Buffers safely. */
function formatValue(value: unknown): string {
    if (Buffer.isBuffer(value)) return `Buffer(Length: ${value.length})`;

    return String(value);
}

/** Throws TypeError if `value` does not match `schema`. */
function assertType(schema: TSchema, value: unknown): void {
    if (!Value.Check(schema, value)) {
        const errors = [...Value.Errors(schema, value)];
        const first = errors[0];
        const message = first
            ? `Expected ${first.schema.type ?? first.schema[Kind] ?? 'unknown'}, got ${formatValue(first.value)} at ${first.path}`
            : 'Type check failed';
        throw new TypeError(message);
    }
}

/** Returns true if `value` matches `schema`. */
function checkType(schema: TSchema, value: unknown): boolean {
    return Value.Check(schema, value);
}

/**
 * Equivalent to typeforce's `maybe(x)`: accepts undefined, null, or a value matching the schema.
 * Use this instead of `Type.Optional()` for fields that may be explicitly `null`.
 */
function Nullable<T extends TSchema>(schema: T) {
    return Type.Optional(Type.Union([schema, Type.Null()]));
}

// ---------------------------------------------------------------------------
// Predicate shorthands (used as `isBuffer(v)`, `isNumber(v)`, etc.)
// ---------------------------------------------------------------------------

function isBuffer(value: unknown): value is Buffer {
    return Buffer.isBuffer(value);
}

function isNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

function isArray(value: unknown): value is unknown[] {
    return Array.isArray(value);
}

function isString(value: unknown): value is string {
    return typeof value === 'string';
}

function isHex(value: unknown): value is string {
    return typeof value === 'string' && /^([0-9a-f]{2})+$/i.test(value);
}

function isSatoshi(value: unknown): value is number {
    return (
        typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        value >= 0 &&
        value <= SATOSHI_MAX
    );
}

export {
    // Custom schema constructors & constants
    BufferNSchema,
    BufferSchema,
    HexSchema,
    Buffer256bit,
    Hash160bit,
    Hash256bit,
    UInt8,
    UInt16,
    UInt32,
    UInt53,

    // Runtime assertion / check
    assertType,
    checkType,
    Nullable,

    // Predicate shorthands
    isBuffer,
    isNumber,
    isArray,
    isString,
    isHex,
    isSatoshi,

    // Re-export Type builder for inline schema construction
    Type,
    Value,
};

export type { TBufferN, TBufferAny, THex };
