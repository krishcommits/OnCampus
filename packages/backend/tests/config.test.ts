import { describe, it, expect } from 'vitest';
import { loadConfig } from '../src/config/index.js';

describe('Backend Configuration Foundation', () => {
  it('loads valid default configuration', () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      PORT: '5000',
    });

    expect(config.NODE_ENV).toBe('test');
    expect(config.PORT).toBe(5000);
    expect(config.HOST).toBe('0.0.0.0');
  });

  it('fails clearly with invalid configuration parameters', () => {
    expect(() => {
      loadConfig({
        PORT: 'invalid-port',
      });
    }).toThrow(/Configuration validation failed/);
  });
});
