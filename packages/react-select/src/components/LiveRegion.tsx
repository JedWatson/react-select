/** @jsx jsx */
import { Fragment, ReactNode, useMemo, useRef } from 'react';
import { jsx } from '@emotion/react';
import useLayoutEffect from 'use-isomorphic-layout-effect';
import A11yText from '../internal/A11yText';
import { defaultAriaLiveMessages, AriaSelection } from '../accessibility';

import { CommonProps, GroupBase, OnChangeValue, Options } from '../types';

// ==============================
// Root Container
// ==============================

export interface LiveRegionProps<
  Option,
  IsMulti extends boolean,
  Group extends GroupBase<Option>
> extends CommonProps<Option, IsMulti, Group> {
  children: ReactNode;
  innerProps: { className?: string };
  // Select state variables
  ariaSelection: AriaSelection<Option, IsMulti>;
  focusedOption: Option | null;
  focusedValue: Option | null;
  selectValue: Options<Option>;
  focusableOptions: Options<Option>;
  isFocused: boolean;
  id: string;
  isAppleDevice: boolean;
}

const messageIds = [
  'aria-selection',
  'aria-focused',
  'aria-results',
  'aria-guidance',
];

const useMessageRegion = (active: boolean, texts: string[]) => {
  const region = useRef<HTMLSpanElement>(null);
  const previous = useRef<{
    active: boolean;
    texts: string[];
    spans: Element[];
  } | null>(null);

  useLayoutEffect(() => {
    const node = region.current!;
    const last = previous.current;
    const spans = last ? last.spans : Array.from(node.children);
    previous.current = { active, texts, spans };
    if (!last || (!active && !last.active)) return;

    // React updates the original spans even when a translator replaces them
    // with clones. Leave unchanged translations in place to avoid re-reading
    // guidance on every key press.
    for (let i = 0; i < spans.length; i++) {
      if (active === last.active && texts[i] === last.texts[i]) continue;
      if (node.contains(spans[i])) continue;
      const copy = node.querySelector('#' + messageIds[i]);
      if (!copy) {
        node.textContent = '';
        node.append(...spans);
        return;
      }
      copy.replaceWith(spans[i]);
    }
  });

  return region;
};

const LiveRegion = <
  Option,
  IsMulti extends boolean,
  Group extends GroupBase<Option>
>(
  props: LiveRegionProps<Option, IsMulti, Group>
) => {
  const {
    ariaSelection,
    focusedOption,
    focusedValue,
    focusableOptions,
    isFocused,
    selectValue,
    selectProps,
    id,
    isAppleDevice,
  } = props;

  const {
    ariaLiveMessages,
    getOptionLabel,
    inputValue,
    isMulti,
    isOptionDisabled,
    isSearchable,
    menuIsOpen,
    options,
    screenReaderStatus,
    tabSelectsValue,
    isLoading,
  } = selectProps;
  const ariaLabel = selectProps['aria-label'];
  const ariaLive = selectProps['aria-live'];

  // Update aria live message configuration when prop changes
  const messages = useMemo(
    () => ({
      ...defaultAriaLiveMessages,
      ...(ariaLiveMessages || {}),
    }),
    [ariaLiveMessages]
  );

  // Update aria live selected option when prop changes
  const ariaSelected = useMemo(() => {
    let message = '';
    if (ariaSelection && messages.onChange) {
      const {
        option,
        options: selectedOptions,
        removedValue,
        removedValues,
        value,
      } = ariaSelection;
      // select-option when !isMulti does not return option so we assume selected option is value
      const asOption = (val: OnChangeValue<Option, IsMulti>): Option | null =>
        !Array.isArray(val) ? (val as Option) : null;

      // If there is just one item from the action then get its label
      const selected = removedValue || option || asOption(value);
      const label = selected ? getOptionLabel(selected) : '';

      // If there are multiple items from the action then return an array of labels
      const multiSelected = selectedOptions || removedValues || undefined;
      const labels = multiSelected ? multiSelected.map(getOptionLabel) : [];

      const onChangeProps = {
        // multiSelected items are usually items that have already been selected
        // or set by the user as a default value so we assume they are not disabled
        isDisabled: selected && isOptionDisabled(selected, selectValue),
        label,
        labels,
        ...ariaSelection,
      };

      message = messages.onChange(onChangeProps);
    }
    return message;
  }, [ariaSelection, messages, isOptionDisabled, selectValue, getOptionLabel]);

  const ariaFocused = useMemo(() => {
    let focusMsg = '';
    const focused = focusedOption || focusedValue;
    const isSelected = !!(
      focusedOption &&
      selectValue &&
      selectValue.includes(focusedOption)
    );

    if (focused && messages.onFocus) {
      const onFocusProps = {
        focused,
        label: getOptionLabel(focused),
        isDisabled: isOptionDisabled(focused, selectValue),
        isSelected,
        options: focusableOptions,
        context:
          focused === focusedOption ? ('menu' as const) : ('value' as const),
        selectValue,
        isAppleDevice,
      };

      focusMsg = messages.onFocus(onFocusProps);
    }
    return focusMsg;
  }, [
    focusedOption,
    focusedValue,
    getOptionLabel,
    isOptionDisabled,
    messages,
    focusableOptions,
    selectValue,
    isAppleDevice,
  ]);

  const ariaResults = useMemo(() => {
    let resultsMsg = '';
    if (menuIsOpen && options.length && !isLoading && messages.onFilter) {
      const resultsMessage = screenReaderStatus({
        count: focusableOptions.length,
      });
      resultsMsg = messages.onFilter({ inputValue, resultsMessage });
    }
    return resultsMsg;
  }, [
    focusableOptions,
    inputValue,
    menuIsOpen,
    messages,
    options,
    screenReaderStatus,
    isLoading,
  ]);

  const isInitialFocus = ariaSelection?.action === 'initial-input-focus';

  const ariaGuidance = useMemo(() => {
    let guidanceMsg = '';
    if (messages.guidance) {
      const context = focusedValue ? 'value' : menuIsOpen ? 'menu' : 'input';
      guidanceMsg = messages.guidance({
        'aria-label': ariaLabel,
        context,
        isDisabled:
          focusedOption && isOptionDisabled(focusedOption, selectValue),
        isMulti,
        isSearchable,
        tabSelectsValue,
        isInitialFocus,
      });
    }
    return guidanceMsg;
  }, [
    ariaLabel,
    focusedOption,
    focusedValue,
    isMulti,
    isOptionDisabled,
    isSearchable,
    menuIsOpen,
    messages,
    selectValue,
    tabSelectsValue,
    isInitialFocus,
  ]);

  const texts = [ariaSelected, ariaFocused, ariaResults, ariaGuidance];
  const live = isFocused && !isInitialFocus;
  const descriptionRef = useMessageRegion(isInitialFocus, texts);
  const logRef = useMessageRegion(live, texts);

  // Translators can reparent these spans. Clear their text instead of removing
  // them from a parent that may no longer contain them.
  const renderMessages = (active: boolean) =>
    messageIds.map((messageId, index) => (
      <span key={messageId} id={active ? messageId : undefined}>
        {active ? texts[index] : ''}
      </span>
    ));

  return (
    <Fragment>
      {/* We use 'aria-describedby' linked to this component for the initial focus */}
      {/* action, then for all other actions we use the live region below */}
      <A11yText id={id} innerRef={descriptionRef}>
        {renderMessages(isInitialFocus)}
      </A11yText>
      <A11yText
        innerRef={logRef}
        aria-live={ariaLive}
        aria-atomic="false"
        aria-relevant="additions text"
        role="log"
      >
        {renderMessages(live)}
      </A11yText>
    </Fragment>
  );
};

export default LiveRegion;
