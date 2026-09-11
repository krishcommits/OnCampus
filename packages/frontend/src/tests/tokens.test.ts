import { describe, it, expect } from 'vitest';
import {
  BRAND_TOKENS,
  SPACING_SCALE,
  RADIUS_SCALE,
  TYPOGRAPHY_SCALE,
  GLASS_ELEVATION,
  MOTION_TOKENS,
} from '../lib/tokens';

describe('Design Tokens Foundation', () => {
  it('defines correct brand constants matching docs/ui-ux-design.md', () => {
    expect(BRAND_TOKENS.name).toBe('OnCampus');
    expect(BRAND_TOKENS.logoPath).toBe('/brand/oncampus-logo.png');
    expect(BRAND_TOKENS.colors.light.primary).toBe('#2563EB');
    expect(BRAND_TOKENS.colors.dark.primary).toBe('#3B82F6');
    expect(BRAND_TOKENS.colors.light.canvas).toBe('#F8FAFC');
    expect(BRAND_TOKENS.colors.dark.canvas).toBe('#0B0F19');
  });

  it('defines valid semantic colors for both light and dark themes', () => {
    expect(BRAND_TOKENS.semantic.light.success).toBe('#16A34A');
    expect(BRAND_TOKENS.semantic.dark.success).toBe('#22C55E');
    expect(BRAND_TOKENS.semantic.light.emergency).toBe('#E11D48');
    expect(BRAND_TOKENS.semantic.dark.emergency).toBe('#F43F5E');
    expect(BRAND_TOKENS.semantic.light.danger).toBe('#DC2626');
  });

  it('defines the 8-point rhythm spatial scale', () => {
    expect(SPACING_SCALE.space1).toBe('4px');
    expect(SPACING_SCALE.space2).toBe('8px');
    expect(SPACING_SCALE.space3).toBe('12px');
    expect(SPACING_SCALE.space4).toBe('16px');
    expect(SPACING_SCALE.space6).toBe('24px');
    expect(SPACING_SCALE.space8).toBe('32px');
    expect(SPACING_SCALE.space12).toBe('48px');
    expect(SPACING_SCALE.space16).toBe('64px');
  });

  it('defines standard radius scale', () => {
    expect(RADIUS_SCALE.sm).toBe('6px');
    expect(RADIUS_SCALE.md).toBe('10px');
    expect(RADIUS_SCALE.lg).toBe('16px');
    expect(RADIUS_SCALE.xl).toBe('24px');
    expect(RADIUS_SCALE.full).toBe('9999px');
  });

  it('defines the 9 typography levels with valid scales and weights', () => {
    expect(TYPOGRAPHY_SCALE.displayHero.size).toBe('2.75rem');
    expect(TYPOGRAPHY_SCALE.pageTitle.size).toBe('2.00rem');
    expect(TYPOGRAPHY_SCALE.sectionHeading.size).toBe('1.50rem');
    expect(TYPOGRAPHY_SCALE.subheading.size).toBe('1.125rem');
    expect(TYPOGRAPHY_SCALE.bodyPrimary.size).toBe('0.9375rem');
    expect(TYPOGRAPHY_SCALE.bodySecondary.size).toBe('0.8125rem');
    expect(TYPOGRAPHY_SCALE.overline.size).toBe('0.6875rem');
    expect(TYPOGRAPHY_SCALE.numeric.size).toBe('1.75rem');
    expect(TYPOGRAPHY_SCALE.code.size).toBe('0.8125rem');
  });

  it('defines glass elevation blur levels', () => {
    expect(GLASS_ELEVATION.nav.blur).toBe('16px');
    expect(GLASS_ELEVATION.panel.blur).toBe('20px');
    expect(GLASS_ELEVATION.modal.blur).toBe('24px');
  });

  it('defines motion tokens with fluid cubic bezier', () => {
    expect(MOTION_TOKENS.easing).toContain('cubic-bezier');
    expect(MOTION_TOKENS.durationNormal).toBe('200ms');
  });
});
