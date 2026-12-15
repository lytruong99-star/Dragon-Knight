import { afterEach, describe, expect, it } from 'vitest';
import { fxQualityScale, setFxQuality } from '../../src/rendering/fx';
import { lampPosts } from '../../src/rendering/props';
import { computeActorLod, shouldCastStaticShadow } from '../../src/rendering/world-view';

describe('Tối ưu rendering iPad (T-502)', () => {
  afterEach(() => {
    setFxQuality('high');
  });

  it('tắt đổ bóng cho núi/đồi đường chân trời và lá sen, giữ nguyên cho nhà/cây', () => {
    expect(shouldCastStaticShadow('mountain_a')).toBe(false);
    expect(shouldCastStaticShadow('hill_a')).toBe(false);
    expect(shouldCastStaticShadow('hills_b_trees')).toBe(false);
    expect(shouldCastStaticShadow('waterlily')).toBe(false);
    expect(shouldCastStaticShadow('waterplant')).toBe(false);
    expect(shouldCastStaticShadow('bld_castle')).toBe(true);
    expect(shouldCastStaticShadow('tree_a')).toBe(true);
  });

  it('tính đúng 3 bậc LOD khoảng cách theo mức đồ họa', () => {
    expect(computeActorLod(10 * 10, 'low')).toBe(0);
    expect(computeActorLod(30 * 30, 'low')).toBe(1);
    expect(computeActorLod(50 * 50, 'low')).toBe(2);

    expect(computeActorLod(30 * 30, 'medium')).toBe(0);
    expect(computeActorLod(50 * 50, 'medium')).toBe(1);
    expect(computeActorLod(70 * 70, 'medium')).toBe(2);

    expect(computeActorLod(40 * 40, 'high')).toBe(0);
    expect(computeActorLod(60 * 60, 'high')).toBe(1);
    expect(computeActorLod(90 * 90, 'high')).toBe(2);
  });

  it('lampPosts gộp nhiều cột đèn thành đúng 3 InstancedMesh', () => {
    const g = lampPosts([[0, 0, 0], [5, 0, 5], [10, 0, -3], [-4, 0, 8]]);
    expect(g.children).toHaveLength(3);
    expect(g.children.every((c) => (c as { isInstancedMesh?: boolean }).isInstancedMesh)).toBe(true);
    expect(typeof g.userData.setNight).toBe('function');
  });

  it('mật độ hạt VFX giảm theo mức đồ họa thấp/trung bình', () => {
    setFxQuality('high');
    expect(fxQualityScale()).toBe(1);
    setFxQuality('medium');
    expect(fxQualityScale()).toBeLessThan(1);
    setFxQuality('low');
    expect(fxQualityScale()).toBeLessThan(0.5);
  });
});
