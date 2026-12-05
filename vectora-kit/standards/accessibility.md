# Standard: Accessibility

## Scope

All user interfaces.

## Rules

1. Target WCAG 2.2 level AA unless an approved document sets otherwise.
2. Native semantic elements first; ARIA only to fill gaps.
3. Everything operable by keyboard with visible focus and logical order; dialogs manage focus.
4. Text alternatives, labels and error messages are associated programmatically.
5. Contrast ratios meet AA; motion respects `prefers-reduced-motion`.
6. Automated checks (axe) run in component and E2E tests; key flows get a screen reader pass before release.

## Checks

- [ ] Automated a11y checks clean.
- [ ] Keyboard-only pass on new flows.
