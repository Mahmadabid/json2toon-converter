import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { jsonToToon, toonToJson } from '../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Load a fixture pair by name */
function loadFixture(name) {
  const jsonPath = resolve(__dirname, `fixtures/${name}.json`);
  const toonPath = resolve(__dirname, `fixtures/${name}.toon`);
  return {
    json: JSON.parse(readFileSync(jsonPath, 'utf8')),
    toon: readFileSync(toonPath, 'utf8'),
  };
}

// ────────────────────────────────────────────
// Original unit tests
// ────────────────────────────────────────────

describe('jsonToToon', () => {
  it('converts a simple JS object to TOON', () => {
    const result = jsonToToon({ name: 'Ada', role: 'dev' });
    expect(result).toContain('name: Ada');
    expect(result).toContain('role: dev');
  });

  it('converts a JSON string to TOON', () => {
    const json = '{"name":"Ada","role":"dev"}';
    const result = jsonToToon(json);
    expect(result).toContain('name: Ada');
    expect(result).toContain('role: dev');
  });

  it('converts tabular arrays of objects to TOON', () => {
    const data = {
      users: [
        { id: 1, name: 'Alice', role: 'admin' },
        { id: 2, name: 'Bob', role: 'user' },
      ],
    };
    const result = jsonToToon(data);
    expect(result).toContain('users[2]{id,name,role}:');
    expect(result).toContain('1,Alice,admin');
    expect(result).toContain('2,Bob,user');
  });

  it('converts primitive arrays to TOON', () => {
    const data = { tags: ['admin', 'ops', 'dev'] };
    const result = jsonToToon(data);
    expect(result).toContain('tags[3]:');
    expect(result).toContain('admin,ops,dev');
  });

  it('converts nested objects to TOON', () => {
    const data = { user: { id: 1, name: 'Ada' } };
    const result = jsonToToon(data);
    expect(result).toContain('user:');
    expect(result).toContain('id: 1');
    expect(result).toContain('name: Ada');
  });

  it('handles null', () => {
    expect(jsonToToon(null)).toBe('null');
  });

  it('handles empty object', () => {
    expect(jsonToToon({})).toBe('');
  });

  it('handles empty array', () => {
    expect(jsonToToon([])).toBe('[0]:');
  });

  it('throws on invalid JSON string', () => {
    expect(() => jsonToToon('not valid json')).toThrow('jsonToToon: Invalid JSON string');
  });

  it('accepts delimiter option', () => {
    const data = {
      items: [
        { sku: 'A1', qty: 2 },
        { sku: 'B2', qty: 1 },
      ],
    };
    const result = jsonToToon(data, { delimiter: '|' });
    expect(result).toContain('|');
  });
});

describe('toonToJson', () => {
  it('converts simple TOON to JSON string', () => {
    const toon = 'name: Ada\nrole: dev';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({ name: 'Ada', role: 'dev' });
  });

  it('returns raw JS object when raw option is true', () => {
    const toon = 'name: Ada\nrole: dev';
    const result = toonToJson(toon, { raw: true });
    expect(result).toEqual({ name: 'Ada', role: 'dev' });
  });

  it('converts tabular TOON to JSON', () => {
    // Use jsonToToon to produce correctly-formatted TOON (with proper indentation)
    const original = {
      users: [
        { id: 1, name: 'Alice', role: 'admin' },
        { id: 2, name: 'Bob', role: 'user' },
      ],
    };
    const toon = jsonToToon(original);
    const result = toonToJson(toon, { raw: true });
    expect(result).toEqual(original);
  });

  it('respects jsonIndent option', () => {
    const toon = 'name: Ada';
    const compact = toonToJson(toon, { jsonIndent: 0 });
    expect(compact).toBe('{"name":"Ada"}');
  });

  it('throws on non-string input', () => {
    expect(() => toonToJson(123)).toThrow('toonToJson: Input must be a TOON string');
  });
});

describe('round-trip', () => {
  it('JSON → TOON → JSON round-trip preserves data', () => {
    const original = {
      context: { task: 'Test', location: 'Here' },
      friends: ['ana', 'luis', 'sam'],
      stats: [
        { id: 1, name: 'Blue Lake', distanceKm: 7.5 },
        { id: 2, name: 'Ridge Overlook', distanceKm: 9.2 },
      ],
    };

    const toon = jsonToToon(original);
    const roundTripped = toonToJson(toon, { raw: true });
    expect(roundTripped).toEqual(original);
  });

  it('JSON string → TOON → JSON string round-trip', () => {
    const original = { x: 1, y: true, z: null };
    const jsonStr = JSON.stringify(original);
    const toon = jsonToToon(jsonStr);
    const result = toonToJson(toon, { raw: true });
    expect(result).toEqual(original);
  });
});

// ────────────────────────────────────────────
// Fixture-based complex tests
// ────────────────────────────────────────────

describe('fixture: users — basic tabular array', () => {
  const { json, toon } = loadFixture('users');

  it('jsonToToon produces the expected TOON output', () => {
    expect(jsonToToon(json)).toBe(toon);
  });

  it('toonToJson reconstructs the original JSON', () => {
    expect(toonToJson(toon, { raw: true })).toEqual(json);
  });

  it('TOON contains tabular header with correct count and fields', () => {
    const result = jsonToToon(json);
    expect(result).toContain('users[3]{id,username,active}:');
  });

  it('TOON contains all 3 rows', () => {
    const result = jsonToToon(json);
    expect(result).toContain('1,alice,true');
    expect(result).toContain('2,bob,false');
    expect(result).toContain('3,charlie,true');
  });

  it('round-trip JSON string → TOON → JSON string', () => {
    const jsonStr = JSON.stringify(json);
    const toonResult = jsonToToon(jsonStr);
    const backToJson = toonToJson(toonResult, { raw: true });
    expect(backToJson).toEqual(json);
  });
});

describe('fixture: settings — nested objects with simple array', () => {
  const { json, toon } = loadFixture('settings');

  it('jsonToToon produces the expected TOON output', () => {
    expect(jsonToToon(json)).toBe(toon);
  });

  it('toonToJson reconstructs the original JSON', () => {
    expect(toonToJson(toon, { raw: true })).toEqual(json);
  });

  it('TOON encodes nested objects with indentation', () => {
    const result = jsonToToon(json);
    expect(result).toContain('notifications:');
    expect(result).toContain('  email: true');
    expect(result).toContain('  sms:');
    expect(result).toContain('    enabled: false');
    expect(result).toContain('    number: null');
  });

  it('TOON encodes primitive array inline', () => {
    const result = jsonToToon(json);
    expect(result).toContain('tags[3]: urgent,review,archived');
  });

  it('handles null value inside nested object', () => {
    const result = toonToJson(toon, { raw: true });
    expect(result.notifications.sms.number).toBeNull();
  });
});

describe('fixture: ecommerce — mixed structure', () => {
  const { json, toon } = loadFixture('ecommerce');

  it('jsonToToon produces the expected TOON output', () => {
    expect(jsonToToon(json)).toBe(toon);
  });

  it('toonToJson reconstructs the original JSON', () => {
    expect(toonToJson(toon, { raw: true })).toEqual(json);
  });

  it('TOON encodes primitive, nested object and tabular array together', () => {
    const result = jsonToToon(json);
    expect(result).toContain('orderId: ORD-12345');
    expect(result).toContain('customer:');
    expect(result).toContain('  name: Jane Doe');
    expect(result).toContain('items[3]{sku,price,quantity}:');
    expect(result).toContain('isPaid: true');
  });

  it('tabular rows encode numbers correctly', () => {
    const result = jsonToToon(json);
    expect(result).toContain('A1,10.5,2');
    expect(result).toContain('B2,5,5');
    expect(result).toContain('C3,99.99,1');
  });

  it('toonToJson returns valid JSON string with all fields', () => {
    const result = JSON.parse(toonToJson(toon));
    expect(result.orderId).toBe('ORD-12345');
    expect(result.customer.email).toBe('jane@example.com');
    expect(result.items).toHaveLength(3);
    expect(result.isPaid).toBe(true);
  });
});

describe('fixture: weather — timeseries tabular data', () => {
  const { json, toon } = loadFixture('weather');

  it('jsonToToon produces the expected TOON output', () => {
    expect(jsonToToon(json)).toBe(toon);
  });

  it('toonToJson reconstructs the original JSON', () => {
    expect(toonToJson(toon, { raw: true })).toEqual(json);
  });

  it('TOON encodes string with space (city name) unquoted', () => {
    const result = jsonToToon(json);
    expect(result).toContain('city: San Francisco');
  });

  it('tabular header declares 5 rows with correct fields', () => {
    const result = jsonToToon(json);
    expect(result).toContain('forecast[5]{day,tempC,rain}:');
  });

  it('all forecast days present in TOON', () => {
    const result = jsonToToon(json);
    expect(result).toContain('Monday,15,false');
    expect(result).toContain('Tuesday,14,true');
    expect(result).toContain('Wednesday,16,false');
    expect(result).toContain('Thursday,18,false');
    expect(result).toContain('Friday,17,true');
  });

  it('decoded forecast array has correct types', () => {
    const result = toonToJson(toon, { raw: true });
    expect(result.forecast[0].day).toBe('Monday');
    expect(result.forecast[0].tempC).toBe(15);
    expect(result.forecast[0].rain).toBe(false);
    expect(result.forecast[1].rain).toBe(true);
  });
});

describe('fixture: library — string escaping and special characters', () => {
  const { json, toon } = loadFixture('library');

  it('jsonToToon produces the expected TOON output', () => {
    expect(jsonToToon(json)).toBe(toon);
  });

  it('toonToJson reconstructs the original JSON', () => {
    expect(toonToJson(toon, { raw: true })).toEqual(json);
  });

  it('TOON quotes strings containing commas', () => {
    const result = jsonToToon(json);
    // "Hitchhiker's Guide, The" must be quoted because it contains a comma
    expect(result).toContain('"Hitchhiker\'s Guide, The"');
  });

  it('unquoted strings with apostrophes remain unquoted', () => {
    // Apostrophes do not require quoting in TOON
    const result = jsonToToon(json);
    expect(result).toContain('Dune,Frank Herbert,1965');
  });

  it('tabular header has correct count and fields', () => {
    const result = jsonToToon(json);
    expect(result).toContain('books[3]{title,author,year}:');
  });

  it('decoded data preserves comma inside string', () => {
    const result = toonToJson(toon, { raw: true });
    expect(result.books[2].title).toBe("Hitchhiker's Guide, The");
    expect(result.books[2].author).toBe('Douglas Adams');
    expect(result.books[2].year).toBe(1979);
  });

  it('all book entries round-trip correctly', () => {
    const result = toonToJson(toon, { raw: true });
    expect(result.books).toHaveLength(3);
    expect(result.books[0].title).toBe('Dune');
    expect(result.books[1].title).toBe('The Left Hand of Darkness');
    expect(result.books[1].author).toBe('Ursula K. Le Guin');
  });
});

describe('fixture: multi_table — multiple tabular arrays in one file', () => {
  const { json, toon } = loadFixture('multi_table');

  it('round-trip preserves highly mixed table definitions', () => {
    const toonResult = jsonToToon(json);
    expect(toonResult).toContain('users[2]');
    expect(toonResult).toContain('metrics[3]');
    expect(toonToJson(toonResult, { raw: true })).toEqual(json);
  });
});

describe('fixture: large_dataset — 21 tablular records for robust encoding', () => {
  const { json, toon } = loadFixture('large_dataset');

  it('produces the expected tabular array for a 21-element list', () => {
    const toonResult = jsonToToon(json);
    expect(toonResult).toContain('records[21]{id,action,status,latencyMs}:');
    expect(toonResult).toContain('A021,LOGOUT,SUCCESS,10');
  });

  it('decode decodes the large list successfully', () => {
    const decoded = toonToJson(toon, { raw: true });
    expect(decoded.dataset.records).toHaveLength(21);
    expect(decoded).toEqual(json);
  });
});

describe('fixture: edge_cases — extreme quoting edge cases', () => {
  const { json, toon } = loadFixture('edge_cases');

  it('safely handles empty strings, strings that look like numbers, quotes, booleans-as-strings', () => {
    const toonResult = jsonToToon(json);
    // booleans as strings requires quoting
    expect(toonResult).toContain('"true"');
    expect(toonResult).toContain('""');
    expect(toonResult).toContain('"42"');
    expect(toonResult).toContain('":"');

    const result = toonToJson(toonResult, { raw: true });
    expect(result).toEqual(json);
  });
});

describe('fixture: deeply_nested — complex nested structures', () => {
  const { json, toon } = loadFixture('deeply_nested');

  it('maintains deep nested topologies alongside inline and tabular arrays', () => {
    const toonResult = jsonToToon(json);
    expect(toonResult).toContain('networking:');
    expect(toonResult).toContain('ports[3]: 80,443,8080'); // Primitives array encodes to format name[length]: items
    
    const result = toonToJson(toonResult, { raw: true });
    expect(result).toEqual(json);
  });
});

describe('fixture: commas_special_chars — dense string encoding', () => {
  const { json, toon } = loadFixture('commas_special_chars');

  it('escapes and quotes string contents holding active delimiters', () => {
    const toonResult = jsonToToon(json);
    expect(toonResult).toContain('"Item 1, Item 2, Item 3"');
    const result = toonToJson(toonResult, { raw: true });
    expect(result).toEqual(json);
  });
});


