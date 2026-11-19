import { describe, it, expect } from 'vitest';
import TOOLS_REGISTRY from '../data/toolsRegistry';

describe('Client Tools Registry', () => {
  it('loads all tools without error', () => {
    expect(Array.isArray(TOOLS_REGISTRY)).toBe(true);
    expect(TOOLS_REGISTRY.length).toBeGreaterThanOrEqual(114);
  });

  it('ensures all tool IDs are unique and URL-safe', () => {
    const ids = TOOLS_REGISTRY.map((t) => t.id);
    const uniqueIds = new Set(ids);
    expect(ids.length).toBe(uniqueIds.size);
    ids.forEach((id) => {
      expect(id).toMatch(/^[a-z0-9-]+$/);
    });
  });

  it('ensures each tool has required schema fields', () => {
    TOOLS_REGISTRY.forEach((tool) => {
      expect(tool.id).toBeDefined();
      expect(tool.name).toBeTruthy();
      expect(tool.description).toBeTruthy();
      expect(tool.category).toBeTruthy();
      expect(tool.route).toMatch(/^\/tools\//);
      expect(['available', 'coming-soon']).toContain(tool.implementationStatus);
      expect(['server', 'client', 'ai']).toContain(tool.processingType);
      expect(Array.isArray(tool.inputFormats)).toBe(true);
      expect(Array.isArray(tool.outputFormats)).toBe(true);
    });
  });
});

