import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/svelte';
import WashProgress from '../../src/lib/monster-wash/WashProgress.svelte';
import { locale } from '../../src/lib/stores/locale.js';
import {
  createWash, tapTool, addWork, finishStep
} from '../../src/lib/monster-wash/washMachine.js';

const segment = (container, id) => container.querySelector(`[data-segment="${id}"]`);

describe('wash progress strip', () => {
  beforeEach(() => locale.set('en'));

  it('renders five labelled segments in stage order', () => {
    const { container } = render(WashProgress, { wash: createWash(7) });
    const ids = [...container.querySelectorAll('[data-segment]')].map((el) => el.dataset.segment);
    expect(ids).toEqual(['suds', 'scrub', 'rinse', 'dry', 'shine']);
    expect(container.querySelector('[data-wash-progress]')).toHaveAccessibleName('Wash progress');

    expect(segment(container, 'suds')).toHaveAttribute('data-segment-state', 'active');
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-value', '0.00');
    expect(segment(container, 'suds')).toHaveAttribute('aria-valuenow', '0');
    expect(segment(container, 'scrub')).toHaveAttribute('data-segment-state', 'locked');
    expect(segment(container, 'scrub')).toHaveAttribute('aria-valuenow', '0');
  });

  it('fills the active segment from work', () => {
    const working = addWork(tapTool(createWash(7), 'suds'), 0.4);
    const { container } = render(WashProgress, { wash: working });
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-value', '0.40');
    expect(segment(container, 'suds')).toHaveAttribute('aria-valuenow', '40');
    expect(segment(container, 'suds').querySelector('.fill')).toHaveStyle({ width: '40%' });
  });

  it('marks a finished stage done and activates the next', () => {
    const finished = finishStep(addWork(tapTool(createWash(7), 'suds'), 1));
    const { container } = render(WashProgress, { wash: finished });
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-state', 'done');
    expect(segment(container, 'suds')).toHaveAttribute('data-segment-value', '1.00');
    expect(segment(container, 'suds')).toHaveAttribute('aria-valuenow', '100');
    expect(segment(container, 'scrub')).toHaveAttribute('data-segment-state', 'active');
    expect(segment(container, 'scrub')).toHaveAttribute('data-segment-value', '0.00');
  });

  it('translates the group label', () => {
    locale.set('it');
    const { container } = render(WashProgress, { wash: createWash(7) });
    expect(container.querySelector('[data-wash-progress]'))
      .toHaveAccessibleName('Avanzamento del lavaggio');
  });
});
