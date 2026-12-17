# District Library

The website of the **Larch Hill District Library**, a front-end project for the EPAM *Fundamentals of Web Development* course.

Readers can:

- read about the library: its story, opening hours, borrowing rules and contacts;
- browse the catalog of books by subject and see when a book on loan is expected back;
- borrow a book that is on the shelf, choosing the first and the last day of the loan;
- see their own loans and return a book;
- look through a photo gallery and find the library on a map.

The site is plain HTML, Sass and JavaScript modules. There is no back end: the data comes from JSON files in `src/api`, loaded with `fetch()` through one API module. The reader's loans and contact messages are saved in the browser's `localStorage`.

## Getting started

`node-sass` 9 runs on Node.js 16 to 20. `.nvmrc` pins Node 20, and newer Node versions have no prebuilt `node-sass` binary.

```sh
nvm use            # or any other way to switch to Node 20
npm ci             # install the exact versions from package-lock.json
npm run compile    # compile src/styles/*.scss to src/dist/style.css and style.min.css
npm run lint       # ESLint (.js) and Stylelint (.scss), no errors and no warnings allowed
npm test           # Jest unit tests with a coverage report
npm start          # serve the site at http://localhost:3000
```

Open the site through `npm start` (or any other static server for `src`). Opening `src/index.html` directly from disk does not work, because browsers block JavaScript modules and `fetch()` on `file://` pages.

The compiled CSS is committed, so the site also runs without compiling first.

## Pages

The site is a single page with hash routes. The menu, slider and breadcrumbs stay in place, and only the content block scrolls.

| Address | Page |
| --- | --- |
| `#/` | Home: welcome, whether the library is open now, catalog search, facts, books due back soon |
| `#/catalog` | Catalog: search, filter by subject and availability, sort, 10 books per page, due dates, Borrow |
| `#/catalog?subject=history` | The catalog for one subject (the Catalog submenu links here) |
| `#/about` | About the library: story, borrowing rules, opening hours |
| `#/gallery` | Gallery of 300 × 300 px photos with a lightbox |
| `#/contacts` | Contacts: map, address, phone, email, opening hours, contact form |
| `#/loans` | My loans: the reader's loans, days left, Return |
| anything else | "Page not found" |

### Borrowing rules

Checking out a book validates the dates (see `src/js/services/loan-rules.js`):

- a loan starts today or at most 7 days ahead, never in the past;
- the return date is after the first day, and a loan lasts at most 28 days;
- a reader has at most 5 books on loan.

## Where each requirement is met

### Part 1: project setup

| Points | Requirement | Where |
| --- | --- | --- |
| 1 | Git repository created | This repository |
| 2 | All local changes are in the remote repository | Everything is committed and pushed |
| 4 | No `node_modules` in the remote repository | `.gitignore` lists `node_modules/` (and `coverage/`) |
| 8 | All required dependencies in `package.json` | `package.json` `devDependencies`: node-sass, ESLint, Stylelint, Jest, Babel, serve. The app itself needs no runtime library. |
| | `compile` script compiles all `.scss` to `.css` | `npm run compile`: `node-sass src/styles --output src/dist` compiles every non-partial file in `src/styles`, plus a minified copy |

### Part 2: web application

| Points | Requirement | Where |
| --- | --- | --- |
| 1 | Semantic HTML | `src/index.html`: `header`, `nav` (menu and breadcrumbs), `main`, `footer`, `section` (slider), `dialog`, `figure`. The pages add `article` (book cards, services, the library's story), `aside`, `section`, `address`, `time` (due dates), `figure` (gallery, map) and `table` (opening hours). |
| 2 | Top menu with `nav`, `ul`, `li`, `a` | `src/index.html`, `<nav class="menu">`. Menu items are separated by a vertical line: `.menu__item + .menu__item` in `src/styles/blocks/_menu.scss`. |
| 3 | The main menu has a submenu | *Catalog* (all books and one link per subject, loaded from the API) and *About us* (the library, gallery). The chevron button opens and closes it (mouse, touch, keyboard); on desktop a mouse pointer also opens it on enter and closes it on leave. Escape and a click outside close it. Tablet and phone: burger button. State lives in `.menu__item--open` + `aria-expanded` (`src/js/components/menu.js`). |
| 3 | Content block fills the space left by the header and breadcrumbs | `src/styles/blocks/_page.scss`: `body.page` is a `100dvh` grid (`auto auto minmax(0, 1fr)`). Only `.page__body` scrolls, so the header, menu, slider and breadcrumbs stay in place. |
| 3 | Correct in all browsers | Standard CSS (Grid, Flexbox, `clamp()`, `min()`, `aspect-ratio`, `object-fit`, `<dialog>`) supported by current Chrome, Edge, Firefox and Safari. No Internet Explorer. |
| 3 | Correct at all screen resolutions | Breakpoints in `abstracts/_variables.scss` (desktop 1100 px, tablet 900 px, phone 600 px) used through the `respond-to` mixin, plus a `short-screen` mixin for landscape phones. Checked from 320 px to 2560 px. |
| 5 | BEM | All classes are `block`, `block__element` or `block--modifier`. Stylelint enforces it with a BEM `selector-class-pattern` in `.stylelintrc.json`. |
| 5 | Image slider in the top block | `src/js/components/slider.js`, slides from `src/api/slides.json`. Full height on Home; a slim band (`.slider--slim`, 120 px desktop, 80 px phone) on every other page so the fixed top block leaves room for the content. Autoplay every 6 s, previous and next arrows, dots, pause button, arrow keys. It pauses while the pointer or keyboard focus is on it. |
| 5 | Map on the Contacts page | `src/js/components/map.js`: OpenStreetMap tiles around the library's coordinates (from `src/api/contacts.json`), a marker, zoom buttons and a link to the full map. No API key or library needed. |
| 6 | No horizontal scroll bar | Flexible grids with `minmax(0, …)`, `min(100%, …)` tile sizes and `overflow-wrap` on long words. Checked at 320, 375, 414, 667, 768, 1024, 1280, 1366, 1920 and 2560 px on every page. |
| 6 | Gallery of 300 × 300 px pictures, with an option for pictures of other sizes | `#/gallery`, `src/js/pages/gallery.js` and `src/styles/blocks/_gallery.scss`. The 12 photos have different sizes and shapes (260 × 390 to 1200 × 480). Every tile is 300 × 300 px, and the reader chooses *Crop to fill the tile* (`object-fit: cover`) or *Show the whole picture* (`object-fit: contain`). Selecting a photo opens it at its original proportions in a lightbox, with its original size. Photos can be filtered by category. |
| 6 | All data loaded through API calls | `src/js/core/api.js`: one `fetch` wrapper with a timeout, error handling and a cache for successful answers. It loads the library information, books and subjects, slides, gallery and contacts from `src/api/*.json`. |
| 6 | Search | Catalog: search by title, author or call number (`matchesSearch` in `src/js/services/catalog.js`). Home page: catalog search box. Gallery: category filter. |
| 6 | Reusable code | ES modules in layers: `core/` (API, router, errors, storage, dates, DOM helpers), `services/` (logic with no DOM), `components/` (slider, menu, breadcrumbs, pagination, modal, checkout, lightbox, map, toast, book card, hours table), `pages/`. Sass: variables, mixins, placeholders and one partial per block. |
| 6 | Error handling | `src/js/core/errors.js`: a failed request shows a message the reader can act on and a *Try again* button. Uncaught errors and unhandled promise rejections are logged and shown in a toast. Unknown addresses get a 404 page. Forms show a message next to each wrong field. When `localStorage` is blocked or full, the app says so and keeps working (`src/js/core/storage.js`). If a map tile fails to load, a message appears. |
| 7 | Client pagination, at most 10 per page | Catalog: `src/js/components/pagination.js` (`paginate`, `pageList`, `paginationHTML`). Previous and Next buttons plus page numbers. The page is kept in the address (`#/catalog?page=2`). |
| 5 | Sort and filter on the data page | Catalog: sort by title, author, year (newest or oldest first) or due date. Filter by subject and by availability (all, on the shelf, on loan). The choices are kept in the address, so they survive a reload and can be shared. |
| 10 | Meets the technical specification | Library information, catalog by subject, due dates of books on loan, and checkout with start and end dates. |

### Sass

`src/styles/style.scss` imports:

- `abstracts/_variables.scss`: colors, type scale, spacing, breakpoints map;
- `abstracts/_functions.scss`: `css-min()`;
- `abstracts/_mixins.scss`: `respond-to`, `respond-from`, `short-screen`, `container`, `focus-ring`, `flex-center`, `square`, `hover-tint`, `visually-hidden`;
- `abstracts/_placeholders.scss`: `%list-reset`, `%button-reset`, `%visually-hidden`, `%surface`, `%input`, `%label`, used with `@extend` across the blocks;
- `base/`: reset and utilities;
- `blocks/`: one partial per BEM block or group of related blocks.

### Project compilation

| Points | Requirement | Where |
| --- | --- | --- |
| 5 | `lint` script, all errors fixed | `npm run lint` runs `eslint --max-warnings 0 .` (`eslint.config.js`) and `stylelint --max-warnings 0 "src/styles/**/*.scss"` (`.stylelintrc.json`, `stylelint-config-standard-scss`). Both pass with no errors and no warnings. |
| 12 | `test` script, all functions covered | `npm test` runs Jest in jsdom (`jest.config.cjs`, tests in `tests/`). Coverage of `src/js` is 100 % for statements, branches, functions and lines, and `coverageThreshold` makes the run fail if any of them drops below 100 %. |

## Project structure

```
src/
  index.html            the page: header (menu, slider), breadcrumbs, content block, footer, dialogs
  api/                  the mock API: library, books, slides, gallery, contacts (JSON)
  assets/               slide and gallery photos, favicon, CREDITS.md
  dist/                 compiled CSS (style.css, style.min.css)
  js/
    main.js             entry point
    app.js              routes, shell, page context, loans and dialogs
    core/               api, router, errors, storage, dates, dom
    services/           catalog, loans, loan-rules, hours, messages (no DOM)
    components/         slider, menu, breadcrumbs, pagination, modal, checkout, lightbox, map, ...
    pages/              home, catalog, about, gallery, contacts, loans, not-found
  styles/
    style.scss          root stylesheet
    abstracts/          variables, functions, mixins, placeholders
    base/               reset, utilities
    blocks/             one partial per block
tests/                  Jest tests, one folder per layer
```

## Credits

Photos from [Unsplash](https://unsplash.com/license), saved through [picsum.photos](https://picsum.photos). Authors are listed in `src/assets/CREDITS.md` and in `src/api/gallery.json`. Map tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

The library, its address and its books on loan are made up for this project.
