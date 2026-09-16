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
    expect(config.ALLOWED_CAMPUS_EMAIL_DOMAINS).toBe(
      'am.students.amrita.edu,students.amrita.edu,amrita.edu',
    );
    expect(config.ALLOWED_CAMPUS_EMAIL_DOMAINS).not.toContain('campus.edu');
  });

  it('fails clearly with invalid configuration parameters', () => {
    expect(() => {
      loadConfig({
        PORT: 'invalid-port',
      });
    }).toThrow(/Configuration validation failed/);
  });
});
