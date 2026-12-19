# The Bistro & Grill

An editorial, responsive restaurant menu with a client-generated table QR experience.

## Live site

[Open the menu and QR welcome screen](https://bistro-menu-deploy.vercel.app/)

[Open Table 01 directly](https://bistro-menu-deploy.vercel.app/?table=01)

On a laptop or landscape tablet, the home page opens the QR welcome screen. Select a table to update the code, download a print-ready SVG or high-resolution PNG, or browse directly. A URL with `?table=01` opens the menu immediately on any device. The QR button in the menu header opens the share screen. Phone visitors without a table parameter browse the menu directly.

## Run locally

Node.js 18 or newer is required for the local server and build.

```sh
npm ci
npm start
```

Open http://localhost:8080/ or http://localhost:8080/?table=01.

```sh
npm test
npm run build
```

The build writes the static site to `dist/`. Vercel uses the included `vercel.json` to run the build and publish that directory. Netlify can use `npm run build` with `dist` as the publish directory. For GitHub Pages, publish the contents of `dist` to the selected Pages source. Relative paths support project subdirectories.

## Edit the menu

All dishes, prices, categories, dietary tags, allergens, image paths, and modifiers live in `menu.json`. Add a unique item ID, use one of the five categories, and put local photos in `images/`. Modifier options have a name and an additional price. The first option is selected by default. Update `taxRate` and `serviceRate` with decimal estimates.

The menu, prices, hours, dietary claims and allergens are illustrative. Verify them with the restaurant before use. Replace the Google Maps search link with the venue's exact location URL when available.

## Ordering

Guests can customize dishes, add kitchen notes, edit quantities and review estimated totals. On desktop the ticket stays visible beside the menu. Smaller screens use a bottom order bar and a dialog. Place Order, Call Server and Request Bill create a full-screen slip for staff verification. No request is transmitted to a point-of-sale system. Connect a restaurant backend before offering electronic order submission.

## QR and printing

The browser generates a real Level H QR code from the current page URL and selected table number. Exports retain a four-module cream quiet zone and use forest-green modules. SVG is recommended for print. Test a physical proof at the intended size before distributing table tents.

The legacy A4 poster generator remains available:

```sh
node poster.js --base https://bistro-menu-deploy.vercel.app/ --table 02
```

The included Table 01 poster points to the live deployment. Regenerate it if the deployment URL changes.

## Offline and assets

The latest menu is cached in localStorage. After the service worker installs on HTTPS or localhost, the app shell, fonts, QR library and menu photos are available offline. Bump the service-worker cache version when changing bundled assets. The initial visit requires a connection.

Inter and Playfair Display are locally hosted under their respective font licenses. The QR library is included under the MIT license. Food photographs are from Unsplash and are listed in `photo-sources.json`; see https://unsplash.com/license. `fetch-photos.cjs` can refresh the source images.

## Verification

`npm test` checks menu data, image paths, QR generation, table routing, filtering and order calculations. Verify the deployed experience on real phones, including scanning printed codes, keyboard navigation and offline reload.
