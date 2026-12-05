# UI design — component rules and state contract

Reference for the [`ui-design`](../SKILL.md) skill. The design system supplies the values; these rules say how to combine them. Order of precedence: the [accessibility standard](../../../../vectora-kit/standards/accessibility.md), then the design system, then these rules. A design-system value that fails the accessibility standard is a finding for the owner, not a reason to keep it.

## State contract

State is what the element is doing now; style is how the design system draws it; type (primary, secondary, ghost) is its emphasis. Every type implements the same states.

| State | When | Rule |
|---|---|---|
| Rest | Default | Reads as interactive without hover: label, shape or colour marks it as a control. |
| Hover | Pointer over it (pointer devices only) | Small, fast change; never the only signal of interactivity, since touch has no hover. |
| Active / pressed | While pressed | Immediate feedback, stronger than hover. |
| Focus-visible | Keyboard focus | A visible indicator distinct from hover, not clipped by overflow, visible on every surface it can sit on. |
| Disabled | Action not available | Visibly inactive without relying on opacity alone; no hover or active response; if the reason is not obvious, explain it nearby. Prefer explaining over disabling. |
| Loading | Action in progress | Keeps its size (no layout shift); label or indicator shows progress; repeated activation is ignored without removing focus (for example `aria-disabled` rather than `disabled`). |
| Error | Invalid or failed | Message next to the element, not colour alone; persists until fixed. |
| Success | Completed | Announced to assistive technology as a status message (4.1.3) and visible long enough to read; then returns to rest unless the result is persistent. |
| Selected / checked | Chosen among options | Distinct from hover and focus; combinable with them. |

- States combine: selected + hover, error + focus. Each combination stays distinguishable.
- Transitions are short and respect reduced-motion preferences; state changes never move surrounding layout.

## Component rules

### Geometry

- **Nested radius.** A rounded child inside a padded rounded parent uses `inner = max(0, outer − gap)`, where the gap is the padding between the two edges. Never copy the parent's radius. With uneven padding use the smallest gap, or compute per corner.
- **Control rows share height.** An input, select or chip next to a button in one row has exactly the button's height; derive it from the same token. Stacked layouts are exempt.
- **Adjacent buttons share size.** Buttons in one group use one size; emphasis changes by type, not by height.
- **Icon inset is balanced.** In a field with a leading or trailing icon, the gap from the edge to the icon equals the gap from the icon to the text: text padding = inset + icon width + inset.
- **Badges hug their content.** A badge is sized by its label; a full-width strip is a banner or alert, not a badge.

### Controls

- **Buttons do not shrink; the row reflows instead.** A button keeps its intrinsic width in a flex row (`flex-shrink: 0`) and its label stays on one line at normal widths. The row that holds buttons wraps or stacks when space runs out (`flex-wrap: wrap`, or a stacked layout at narrow widths). Under zoom, text resize or long translations a label may wrap rather than be clipped or force horizontal scrolling (1.4.10, 1.4.4).
- **Fields are visible on same-colour surfaces.** When a field's fill matches its parent surface, use the nearest fill or border token whose boundary meets non-text contrast against the surface (1.4.11), so the field reads as a control at rest, not only on focus. If no token meets it, report the gap.
- **Native selects are styled like other fields.** Remove the native arrow, draw a chevron with the same inset as other field icons, reserve end padding so text never runs under it, match the other fields' states; on dark surfaces set `color-scheme: dark` so the option list follows the theme.
- **Touch targets** follow the accessibility standard; a small visual control gets a larger hit area, not a larger look.

### Surfaces and content

- **Space before lines.** Separate groups with spacing first, background second, borders last.
- **Elevation has meaning.** Higher elevation for elements that float above others (menus, popovers, dialogs); one light direction for all shadows. In dark themes, express elevation with lighter surfaces rather than darker shadows.
- **Avoid pure black and pure white** for large text and surface areas when the design system offers near values.
- **Empty states** explain what will appear and offer the primary action.
- **Loading** uses skeletons that match the final layout for content areas; spinners only for short, local actions.
- **Overflow** is designed: long names truncate with the full value available on keyboard focus as well as on hover (1.4.13, 2.1.1), long lists paginate or virtualise, numbers align in tables.

## Review checklist

- [ ] Every value maps to a token or to a reported gap.
- [ ] Each interactive element implements every applicable state; focus-visible differs from hover.
- [ ] Nested radii computed; control rows and button groups share height.
- [ ] Icon insets balanced; buttons do not shrink; button rows wrap or stack instead of overflowing.
- [ ] Fields visible at rest on every surface; native selects styled.
- [ ] Empty, loading, error and overflow states rendered at the smallest and largest viewport.
