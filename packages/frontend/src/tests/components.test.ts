import { describe, it, expect } from 'vitest';
import * as UI from '../components/ui';

describe('UI Primitives Inventory', () => {
  it('exports all mandatory Phase 6A UI primitives', () => {
    expect(UI.Button).toBeDefined();
    expect(UI.IconButton).toBeDefined();
    expect(UI.Input).toBeDefined();
    expect(UI.Textarea).toBeDefined();
    expect(UI.Select).toBeDefined();
    expect(UI.Checkbox).toBeDefined();
    expect(UI.Radio).toBeDefined();
    expect(UI.RadioGroup).toBeDefined();
    expect(UI.Card).toBeDefined();
    expect(UI.GlassSurface).toBeDefined();
    expect(UI.Badge).toBeDefined();
    expect(UI.Divider).toBeDefined();
    expect(UI.Avatar).toBeDefined();
    expect(UI.Spinner).toBeDefined();
    expect(UI.Skeleton).toBeDefined();
    expect(UI.LoadingState).toBeDefined();
    expect(UI.EmptyState).toBeDefined();
    expect(UI.ErrorState).toBeDefined();
  });
});
