# Core Suite UI

Shared styles and marks for One Lone Raven's Core Suite tools: design tokens, fonts, the app shell and the components, as plain CSS with a documented markup contract. There is no JavaScript.

## Install

The package is published to GitHub Packages. Point the scope at it in your project's `.npmrc`:

```
@oneloneraven:registry=https://npm.pkg.github.com
```

Then install it:

```
pnpm add @oneloneraven/core-suite-ui
```

In GitHub Actions, give the job `packages: read` and let `actions/setup-node` write the auth for you:

```yaml
permissions:
  contents: read
  packages: read
steps:
  - uses: actions/setup-node@v7
    with:
      registry-url: https://npm.pkg.github.com
      scope: "@oneloneraven"
  - run: pnpm install --frozen-lockfile
    env:
      NODE_AUTH_TOKEN: ${{ github.token }}
```

The package must grant your repository read access in its settings.

## Use

Import the CSS once, from your bundler's entry point:

```js
import "@oneloneraven/core-suite-ui/index.css";
```

`index.css` is the tokens, fonts, base styles, shell and components. Each part is also available alone: `tokens.css`, `fonts.css`, `shell.css` and `components.css`.

The fonts are bundled by your build, so a policy of `style-src 'self'` and `font-src 'self'` is enough. Nothing is loaded from elsewhere.

The theme follows `prefers-color-scheme`. Set `data-theme="light"` or `data-theme="dark"` on `<html>` to force one.

### Marks

The E, G and C marks ship as SVGs and as PNGs at 16, 32, 48 and 180 pixels, in `marks/`. Copy them to a path you serve, such as `/marks/`:

```
marks/e.svg   marks/e-16.png   marks/e-32.png   marks/e-48.png   marks/e-180.png
marks/g.svg   marks/c.svg      (and the same sizes for g and c)
```

To draw a mark in the shell, inline it. Paste the contents of `marks/<letter>.svg` inside a `<symbol viewBox="0 0 64 64">` in a hidden `<svg>` at the top of the page, then reference it:

```html
<svg hidden aria-hidden="true" focusable="false">
  <symbol id="mark-e" viewBox="0 0 64 64">
    <!-- the contents of marks/e.svg, without its outer <svg> element -->
  </symbol>
</svg>

<span class="cs-mark"><svg aria-hidden="true" focusable="false"><use href="#mark-e" /></svg></span>
```

## Markup contract

Every class starts with `cs-`. Each tool passes its own links and text: no addresses are configured here.

### Shell

An app is a top bar over a body holding the navigation and the main area.

```html
<div class="cs-app">
  <header class="cs-topbar">
    <button class="cs-menu" type="button" aria-label="Menu" aria-expanded="false" aria-controls="main-nav">…</button>
    <a class="cs-brand" href="/">
      <span class="cs-mark"><svg aria-hidden="true" focusable="false"><use href="#mark-e" /></svg></span>
      Engage
    </a>
    <div class="cs-topbar-end">
      <label class="cs-search"><svg aria-hidden="true">…</svg><input type="search" aria-label="Search" placeholder="Search"></label>
    </div>
  </header>

  <div class="cs-body">
    <nav class="cs-nav" id="main-nav" aria-label="Main">
      <a class="cs-nav-item" href="…" aria-current="page"><span class="cs-nav-text">Home</span><span class="cs-nav-count">4</span></a>
      <div class="cs-nav-group">
        <span class="cs-nav-label">Products</span>
        <a class="cs-nav-item" href="…"><span class="cs-swatch" style="--swatch: #ff8a1a"></span><span class="cs-nav-text">A product</span><span class="cs-nav-count cs-danger">12</span></a>
      </div>
    </nav>

    <main class="cs-main">
      <div class="cs-page-header">
        <h1 class="cs-title">Home</h1>
        <span class="cs-context">Wednesday 2 December</span>
        <div class="cs-page-actions">…</div>
      </div>
    </main>
  </div>
</div>
```

- `cs-main` takes `cs-narrow` for a readable maximum width.
- Mark the current page with `aria-current="page"`.
- Below 768 pixels the navigation is hidden. The menu button shows, and your script toggles `aria-expanded` on it and the `data-nav-open` attribute on `cs-body`.
- `cs-home` is an icon link to the first page, for a phone layout without a menu button. Put it first in `cs-topbar` and give it an `aria-label`. It shows only below 768 pixels.
- Long names in `cs-nav-text` truncate with an ellipsis.
- `cs-icon` is an image of a product, 16 pixels across with rounded corners. Set the `--icon` custom property for another size.
- `cs-swatch` takes its colour from the `--swatch` custom property.
- A count is for what needs attention. `cs-danger` makes it stronger, and `cs-quiet` is for a number that's only worth knowing. Colour alone can't say which is which, so give each count `role="img"` and an `aria-label`.

#### Expanding navigation

A row that links to a page and opens a list of the pages beneath it.

```html
<nav class="cs-nav cs-wide" id="main-nav" aria-label="Main">
  <a class="cs-nav-item" href="…"><span class="cs-nav-text">Home</span></a>
  <div class="cs-nav-branch">
    <div class="cs-nav-row">
      <a class="cs-nav-item" href="…"><img class="cs-icon" src="…" alt=""><span class="cs-nav-text">A product</span></a>
      <button class="cs-nav-toggle" type="button" aria-label="A product's pages" aria-expanded="true" aria-controls="pages-a"><svg class="cs-expand" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 10h10l-5 5.5z" /></svg></button>
    </div>
    <div class="cs-nav-children" id="pages-a">
      <a class="cs-nav-item" href="…" aria-current="page"><span class="cs-nav-text">Inbox</span><span class="cs-nav-count" role="img" aria-label="2 need a reply">2</span><span class="cs-nav-count cs-quiet" role="img" aria-label="5 unread">5</span></a>
    </div>
  </div>
</nav>
```

- Your script toggles `aria-expanded` on `cs-nav-toggle` and `hidden` on `cs-nav-children`. The toggle comes after the link, at the end of the row. Its icon points down, and turns to point up when the row is open. It turns at once when reduced motion is on.
- `cs-expand` is the small solid chevron in a circle. Use it on the icon of anything else that opens, and set the `--expand` custom property for another size than 18 pixels.
- Rows without a toggle keep its room, so every count ends at the same place.
- `cs-nav-branch` also works outside `cs-nav`, for a page that is the list itself.
- `cs-wide` gives the navigation room for two counts beside a name.

#### Product switcher

To switch between tools, use the switcher in the top bar in place of `cs-brand`. The button names the current tool and the menu links to the others.

```html
<div class="cs-switcher">
  <button class="cs-switcher-button" type="button" id="switcher-button" aria-haspopup="menu" aria-expanded="false" aria-controls="switcher-menu">
    <span class="cs-mark"><svg aria-hidden="true" focusable="false"><use href="#mark-e" /></svg></span>
    Engage
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6" /></svg>
  </button>
  <div class="cs-switcher-menu" id="switcher-menu" role="menu" aria-labelledby="switcher-button" hidden>
    <a class="cs-switcher-item" role="menuitem" tabindex="-1" href="…">
      <span class="cs-mark"><svg aria-hidden="true" focusable="false"><use href="#mark-g" /></svg></span>
      <span>
        <span class="cs-switcher-name">Guardian</span>
        <span class="cs-switcher-desc">A short description</span>
      </span>
    </a>
  </div>
</div>
```

The menu is closed with the `hidden` attribute. Your script toggles it together with `aria-expanded` on the button, and implements the keyboard behaviour described under [Accessibility](#accessibility).

#### Status line

```html
<div class="cs-topbar-end">
  <span class="cs-topbar-status">
    <span class="cs-mark cs-mark-small"><svg aria-hidden="true" focusable="false"><use href="#mark-g" /></svg></span>
    <span class="cs-dot" aria-hidden="true"></span>
    <span class="cs-topbar-status-text">All 23 repositories passing</span>
    <span class="cs-topbar-status-short" aria-hidden="true">All passing</span>
  </span>
</div>
```

The dot takes the same state classes as in a pill. From 768 pixels `cs-topbar-status-text` shows. Below that it is hidden visually, stays available to screen readers, and `cs-topbar-status-short` shows in its place. The short label must state the status in words (for example "All passing", "3 failing" or "Not connected"), so that state is never shown by colour alone.

### Statistics

```html
<div class="cs-stats">
  <div class="cs-stat cs-attention">
    <span class="cs-stat-label">Needs you</span>
    <span class="cs-stat-value">4</span>
    <span class="cs-stat-note">Two products</span>
  </div>
</div>
```

`cs-attention` on a `cs-stat` marks a tile that needs a person.

### Panels and tables

```html
<section class="cs-panel" aria-labelledby="h">
  <div class="cs-panel-header">
    <span class="cs-fire-rule" aria-hidden="true"></span>
    <h2 class="cs-heading" id="h">Needs you</h2>
    <span class="cs-panel-meta">4 items</span>
  </div>
  <div class="cs-scroll">
    <table class="cs-table">
      <thead><tr><th scope="col">Name</th><th scope="col" class="cs-num">Waiting</th><th scope="col" class="cs-actions">Action</th></tr></thead>
      <tbody><tr><td class="cs-truncate">A long name</td><td class="cs-num">2 h</td><td class="cs-actions"><a class="cs-button cs-small" href="…">Open</a></td></tr></tbody>
    </table>
  </div>
</section>
```

A wide table scrolls inside `cs-scroll`. `cs-num` right-aligns numbers, `cs-actions` holds row actions, and `cs-truncate` cuts long text with an ellipsis.

### Buttons, segments and pills

```html
<button class="cs-button" type="button">Secondary</button>
<button class="cs-button cs-primary" type="button">Primary</button>
<button class="cs-button cs-attention" type="button">Approve</button>
<button class="cs-button cs-destructive" type="button">Reject</button>
<a class="cs-button cs-small" href="…">Small</a>

<div class="cs-segmented" role="group" aria-label="Show">
  <button type="button" aria-pressed="true">All</button>
  <button type="button" aria-pressed="false">Passing</button>
</div>

<span class="cs-pill"><span class="cs-dot"></span>Healthy</span>
<span class="cs-pill"><span class="cs-dot cs-dot-attention"></span>Waiting</span>
<span class="cs-pill"><span class="cs-dot cs-dot-danger"></span>Failing</span>
<span class="cs-pill"><span class="cs-dot cs-dot-muted"></span>Paused</span>
```

### Tabs

```html
<nav class="cs-tabs" aria-label="Sections" style="--product: #ff8a1a">
  <a class="cs-tab" href="…" aria-current="page">Overview</a>
  <a class="cs-tab" href="…">Releases</a>
</nav>
```

The current tab's underline uses `--product`, falling back to the text colour.

### Check grid

```html
<table class="cs-table">
  <tbody>
    <tr>
      <td><button class="cs-check" type="button" aria-label="Repository, Visibility: Pass">✓</button></td>
      <td><button class="cs-check cs-fail" type="button" aria-label="Repository, Secrets: Fail">✕</button></td>
      <td><button class="cs-check cs-unknown" type="button" aria-label="Repository, Security: Unknown">?</button></td>
      <td><button class="cs-check cs-na" type="button" aria-label="Repository, Tags: Does not apply">–</button></td>
      <td><button class="cs-check cs-excepted" type="button" aria-label="Repository, Ruleset: Excepted">E</button></td>
    </tr>
  </tbody>
</table>

<ul class="cs-legend">
  <li>✓ Pass</li><li class="cs-fail">✕ Fail</li><li>? Unknown</li>
</ul>
```

Every check carries its state in its accessible name, not only its colour or glyph. `aria-pressed="true"` marks the selected check.

### Detail

```html
<div class="cs-split">
  <section class="cs-panel">…</section>
  <aside class="cs-side" aria-label="Selected result">
    <h2 class="cs-heading">Title</h2>
    <dl class="cs-kv">
      <dt>Checked</dt><dd>00:45:15</dd>
    </dl>
  </aside>
</div>
```

`cs-split` lays two panels side by side, and stacks them on a narrow screen.

### Forms

```html
<div class="cs-field">
  <label class="cs-label" for="reason">Reason</label>
  <input class="cs-input" id="reason" type="text" aria-describedby="reason-hint">
  <span class="cs-hint" id="reason-hint">Say why.</span>
</div>
<div class="cs-field">
  <label class="cs-label" for="date">Expires</label>
  <input class="cs-input" id="date" type="text" aria-invalid="true" aria-describedby="date-error">
  <span class="cs-error" id="date-error">Enter a date.</span>
</div>
```

### Text sizes

The base type is 14 pixels. Page titles use `cs-title`, section headings `cs-heading`, and table and metadata text 13 pixels.

## Class reference

Every class the CSS defines, by part. Anything not listed here is not part of the contract.

- Shell: `.cs-app`, `.cs-topbar`, `.cs-topbar-end`, `.cs-brand`, `.cs-mark`, `.cs-mark-small`, `.cs-menu`, `.cs-home`, `.cs-switcher`, `.cs-switcher-button`, `.cs-switcher-menu`, `.cs-switcher-item`, `.cs-switcher-name`, `.cs-switcher-desc`, `.cs-topbar-status`, `.cs-topbar-status-text`, `.cs-topbar-status-short`, `.cs-search`, `.cs-body`, `.cs-nav`, `.cs-nav-group`, `.cs-nav-label`, `.cs-nav-item`, `.cs-nav-text`, `.cs-nav-count`, `.cs-quiet`, `.cs-wide`, `.cs-nav-branch`, `.cs-nav-row`, `.cs-nav-toggle`, `.cs-expand`, `.cs-nav-children`, `.cs-icon`, `.cs-swatch`, `.cs-main`, `.cs-narrow`, `.cs-page-header`, `.cs-title`, `.cs-context`, `.cs-page-actions`
- Statistics: `.cs-stats`, `.cs-stat`, `.cs-stat-label`, `.cs-stat-value`, `.cs-stat-note`
- Panels and tables: `.cs-panel`, `.cs-panel-header`, `.cs-panel-meta`, `.cs-heading`, `.cs-fire-rule`, `.cs-scroll`, `.cs-table`, `.cs-num`, `.cs-actions`, `.cs-truncate`
- Controls: `.cs-button`, `.cs-primary`, `.cs-attention`, `.cs-destructive`, `.cs-danger`, `.cs-small`, `.cs-segmented`, `.cs-pill`, `.cs-dot`, `.cs-dot-attention`, `.cs-dot-danger`, `.cs-dot-muted`, `.cs-tabs`, `.cs-tab`
- Check grid: `.cs-check`, `.cs-fail`, `.cs-unknown`, `.cs-na`, `.cs-excepted`, `.cs-legend`
- Detail: `.cs-split`, `.cs-side`, `.cs-kv`
- Forms: `.cs-field`, `.cs-label`, `.cs-input`, `.cs-hint`, `.cs-error`

`.cs-attention` applies to `.cs-stat` and `.cs-button`, `.cs-danger` and `.cs-quiet` to `.cs-nav-count`, and `.cs-wide` to `.cs-nav`. A `.cs-check` with no state class is a pass.

## Accessibility

Both themes meet WCAG 2.2 AA, checked with axe in Chromium and Firefox on every change. Controls are 32 pixels high (28 for small ones), and 44 under a coarse pointer. Focus is a 2 pixel outline in the accent colour with a 2 pixel offset.

The package ships no JavaScript, so each tool implements the keyboard behaviour of the product switcher:

- Enter, Space or Arrow Down on the button opens the menu and focuses the first item.
- Arrow Up and Arrow Down move between items.
- Escape closes the menu and returns focus to the button.
- A click outside the switcher closes the menu.
- Tabbing out of the menu closes it.

## Versioning

The package follows semantic versioning, and the markup contract above is the public interface. Renaming or removing a class, or changing the structure a class requires, is a major version. Adding a class or a token is a minor version. A visual or bug fix is a patch.

## Contributing

Every change starts as an issue and lands through a pull request. See the
[workflow](docs/workflow.md), the [coding standards](docs/coding-standards.md)
and the [definition of done](docs/definition-of-done.md).

## Security

See the [security policy](SECURITY.md).

## Licence

Licensed under the [One Lone Raven Noncommercial Licence](LICENSE.md), with its
[schedule](LICENSE-SCHEDULE.md).
