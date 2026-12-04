import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ToolProp from '../../src/lib/monster-wash/ToolProp.svelte';

describe('tool props', () => {
  it('renders a chunky svg prop for each step', () => {
    for (const name of ['suds', 'scrub', 'rinse', 'dry', 'shine']) {
      const { container, unmount } = render(ToolProp, { props: { name } });
      expect(container.querySelector(`[data-tool-prop="${name}"]`)).toBeTruthy();
      expect(container.querySelector('svg')).toBeTruthy();
      unmount();
    }
  });
});
