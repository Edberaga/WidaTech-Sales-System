import { describe, it, expect } from 'vitest';

describe('frontend smoke', () => {
  it('passes baseline assertion', () => {
    expect(1 + 1).toBe(2);
  });
});
