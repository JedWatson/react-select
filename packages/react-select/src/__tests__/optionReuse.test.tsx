import * as React from 'react';
import { render, fireEvent } from '@testing-library/react';

import Select from '../Select';
import { components } from '../components';
import { OptionProps } from '../components/Option';
import { noop } from '../utils';
import { OPTIONS, Option } from './constants';

const PROPS = {
  classNamePrefix: 'react-select',
  inputValue: '',
  menuIsOpen: true,
  onChange: noop,
  onInputChange: noop,
  onMenuClose: noop,
  onMenuOpen: noop,
  options: OPTIONS,
  value: null,
};

const getOptions = (container: HTMLElement) =>
  container.querySelectorAll('.react-select__option');

test('hovering re-renders only the options whose focus changed', () => {
  const onRender = jest.fn();
  const CountingOption = (props: OptionProps<Option>) => {
    onRender(props.label);
    return <components.Option {...props} />;
  };
  const { container } = render(
    <Select {...PROPS} components={{ Option: CountingOption }} />
  );
  fireEvent.mouseOver(getOptions(container)[0]);
  onRender.mockClear();

  // move focus from the first option to the fourth
  fireEvent.mouseOver(getOptions(container)[3]);

  expect(onRender.mock.calls).toEqual([['0'], ['3']]);
});

test('selects the new object when an option is replaced in place', () => {
  const options = [...OPTIONS];
  const onChange = jest.fn();
  const props = { ...PROPS, options, onChange };
  const { container, rerender } = render(<Select {...props} />);

  const replacement = { ...options[1] };
  options[1] = replacement;
  rerender(<Select {...props} />);
  fireEvent.click(getOptions(container)[1]);

  expect(onChange.mock.calls[0][0]).toBe(replacement);
});

test('omits aria-selected on Apple devices when the menu starts open', () => {
  const platform = jest
    .spyOn(window.navigator, 'platform', 'get')
    .mockReturnValue('MacIntel');

  const { container } = render(<Select {...PROPS} />);

  expect(getOptions(container)[0].hasAttribute('aria-selected')).toBe(false);
  platform.mockRestore();
});