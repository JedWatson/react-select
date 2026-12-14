import React from 'react';
import { render } from '@testing-library/react';

import Select from '../stateManager';
import { MenuProps } from '../components/Menu';
import { GroupBase } from '../types';

type Option = { label: string; value: string };

const options = Array.from({ length: 20 }, (_, index) => ({
  label: 'Option ' + index,
  value: String(index),
}));

function TestMenu(props: MenuProps<Option, false, GroupBase<Option>>) {
  return (
    <div
      {...props.innerProps}
      ref={props.innerRef}
      data-testid="menu"
      data-placement={props.placement}
      style={{ position: 'absolute', marginTop: 8, marginBottom: 8 }}
    >
      {props.children}
    </div>
  );
}

describe('menu placement after loading', () => {
  let controlTop: number;

  function rect(top: number, height: number): DOMRect {
    return {
      top,
      bottom: top + height,
      left: 0,
      right: 300,
      width: 300,
      height,
      x: 0,
      y: top,
      toJSON: () => ({}),
    };
  }

  beforeEach(() => {
    controlTop = window.innerHeight - 100;
    jest
      .spyOn(HTMLElement.prototype, 'offsetParent', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.parentElement;
      });
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this === document.documentElement) {
          return rect(0, window.innerHeight);
        }
        if (this.dataset.testid === 'menu') {
          const height = this.querySelector('[role="option"]') ? 300 : 42;
          const top =
            this.dataset.placement === 'top'
              ? controlTop - 8 - height
              : controlTop + 46;
          return rect(top, height);
        }
        return rect(controlTop, 38);
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test.each([
    ['near the bottom', 100, 'bottom', 'top'],
    ['with enough room below', 600, 'bottom', 'bottom'],
    ['already above the control', 50, 'top', 'top'],
  ])('recalculates auto placement %s', (_, space, initial, loaded) => {
    controlTop = window.innerHeight - (space as number);
    const props = {
      components: { Menu: TestMenu },
      menuIsOpen: true,
      menuPlacement: 'auto' as const,
      menuShouldScrollIntoView: false,
    };
    const { getByTestId, rerender } = render(
      <Select {...props} isLoading options={[]} />
    );
    expect(getByTestId('menu').getAttribute('data-placement')).toBe(initial);

    rerender(<Select {...props} isLoading={false} options={options} />);
    expect(getByTestId('menu').getAttribute('data-placement')).toBe(loaded);
  });
});
