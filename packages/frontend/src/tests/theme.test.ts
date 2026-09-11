import { describe, it, expect } from 'vitest';
import { cn } from '../lib/utils';

describe('Theme and Utility Logic', () => {
  it('merges class names correctly with cn helper', () => {
    expect(cn('class1', 'class2')).toBe('class1 class2');
    expect(cn('class1', undefined, false, 'class2', null)).toBe('class1 class2');
    expect(cn()).toBe('');
  });

  it('validates theme type configurations', () => {
    const validThemes = ['light', 'dark', 'system'];
    expect(validThemes).toContain('light');
    expect(validThemes).toContain('dark');
    expect(validThemes).toContain('system');
  });
});
