import { encode, decode } from '@toon-format/toon';
import type { EncodeOptions, DecodeOptions, JsonValue, Delimiter } from '@toon-format/toon';

// ── Public option types ────────────────────────

export interface JsonToToonOptions {
  /** Indentation width for TOON output (default: 2) */
  indent?: number;
  /** Delimiter for tabular arrays: ',' | '\t' | '|' (default: ',') */
  delimiter?: Delimiter;
  /** Key folding mode (default: 'off') */
  keyFolding?: 'off' | 'safe';
}

export interface ToonToJsonOptions {
  /** If true, returns the parsed JS value instead of a JSON string (default: false) */
  raw?: boolean;
  /** JSON.stringify indentation when returning a string (default: 2) */
  jsonIndent?: number;
  /** Enable strict TOON parsing (default: true) */
  strict?: boolean;
  /** TOON indentation width used during decoding (default: 2) */
  indent?: number;
  /** Path expansion: 'off' | 'safe' (default: 'off') */
  expandPaths?: 'off' | 'safe';
}

// ── Core functions ─────────────────────────────

/**
 * Convert JSON to TOON format.
 *
 * @param input - A JSON string or any JSON-serializable value.
 * @param options - Encoding options.
 * @returns TOON-formatted string.
 *
 * @example
 * ```ts
 * jsonToToon({ name: 'Ada', role: 'dev' });
 * // => "name: Ada\nrole: dev"
 *
 * jsonToToon('{"users":[{"id":1,"name":"Alice"}]}');
 * // => "users[1]{id,name}:\n  1,Alice"
 * ```
 */
export function jsonToToon(input: string | JsonValue, options: JsonToToonOptions = {}): string {
  let data: unknown;

  if (typeof input === 'string') {
    try {
      data = JSON.parse(input);
    } catch (err) {
      throw new Error(`jsonToToon: Invalid JSON string — ${(err as Error).message}`);
    }
  } else {
    data = input;
  }

  const encodeOptions: EncodeOptions = {};
  if (options.indent !== undefined) encodeOptions.indent = options.indent;
  if (options.delimiter !== undefined) encodeOptions.delimiter = options.delimiter;
  if (options.keyFolding !== undefined) encodeOptions.keyFolding = options.keyFolding;

  return encode(data, encodeOptions);
}

/**
 * Convert TOON format to JSON.
 *
 * @param input - A TOON-formatted string.
 * @param options - Decoding options.
 * @returns JSON string by default, or the parsed JS value if `options.raw` is `true`.
 *
 * @example
 * ```ts
 * toonToJson("name: Ada\nrole: dev");
 * // => '{\n  "name": "Ada",\n  "role": "dev"\n}'
 *
 * toonToJson("name: Ada", { raw: true });
 * // => { name: 'Ada' }
 * ```
 */
export function toonToJson(input: string, options?: ToonToJsonOptions & { raw: true }): JsonValue;
export function toonToJson(input: string, options?: ToonToJsonOptions & { raw?: false }): string;
export function toonToJson(input: string, options?: ToonToJsonOptions): string | JsonValue;
export function toonToJson(input: string, options: ToonToJsonOptions = {}): string | JsonValue {
  if (typeof input !== 'string') {
    throw new Error('toonToJson: Input must be a TOON string.');
  }

  const decodeOptions: DecodeOptions = {};
  if (options.strict !== undefined) decodeOptions.strict = options.strict;
  if (options.indent !== undefined) decodeOptions.indent = options.indent;
  if (options.expandPaths !== undefined) decodeOptions.expandPaths = options.expandPaths;

  const parsed = decode(input, decodeOptions);

  if (options.raw) {
    return parsed;
  }

  const jsonIndent = options.jsonIndent !== undefined ? options.jsonIndent : 2;
  return JSON.stringify(parsed, null, jsonIndent);
}
