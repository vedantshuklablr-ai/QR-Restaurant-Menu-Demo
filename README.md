# The Bistro & Grill

A dependency-free static menu and A4 vector poster generator. Node.js 18 or newer is needed for local serving, tests, and poster generation. The deployed menu uses plain HTML, CSS, JavaScript, and JSON.

## Run locally

```powershell
npm start
```

Open http://localhost:8080/?table=01 in a browser. For browse-only mode, open http://localhost:8080/. Set PORT to change the local port. Opening index.html directly does not support JSON fetching or the service worker.

## Deploy

For Vercel, import this repository. The included vercel.json runs npm run build and publishes dist/. For other hosts, run npm run build and publish dist/. The static files are index.html, style.css, app.js, menu.json, and sw.js. On Vercel or Netlify, use the project root as the output directory with no build command. On GitHub Pages, publish these files from the selected branch and folder. Relative asset paths also support a project subdirectory. No runtime packages or external image services are required.

Check the deployed URL with and without ?table=01. Service workers and clipboard access require a secure context, with localhost allowed for development. The first visit needs a connection. After the service worker installs, the app shell is available offline. The last fetched menu is also stored in localStorage and displayed immediately on subsequent visits. If storage is unavailable, the app still works online. When a menu changes while an order is open, the new data is used on the next page load.

## Edit the menu

Edit menu.json. Categories are listed in display order. Each item has a unique id, category, name, description, price, tags, allergens, image, art, and modifiers. Prices are in the configured currency. Set taxRate and serviceRate to decimal estimates appropriate for the venue. Required modifiers have a preselected first option. Modifier prices are added per item. Use a relative image path or HTTPS image URL in image, or leave it blank for the built-in illustration. Images load lazily and fall back to an illustration if loading fails. Add any local image files to the deployed site and to the service worker FILES list for offline use.

The dishes, prices, tax rate and hours are illustrative. Have the restaurant verify recipes, dietary claims, allergens, pricing, hours and applicable charges before publishing. Set locationUrl to the restaurant's real map link. The default opens a name search. Set locationLabel to the preferred link text.

## Generate table posters

Replace the example domain with the deployed HTTPS menu URL.

```powershell
node poster.js --base https://yourdomain.com/ --table 01
node poster.js --base https://yourdomain.com/ --table 02
```

For a batch:

```powershell
1..20 | ForEach-Object {
  node poster.js --base https://yourdomain.com/ --table ('{0:D2}' -f $_)
}
```

Each run writes posters/table-01.svg and posters/table-01-qr.svg, using the supplied table number. Use --out to choose another output directory. The base can include a path, such as https://yourdomain.com/menu/. Use a clean HTTPS URL without a query or fragment. The complete URL must fit within 58 UTF-8 bytes. The generator preserves leading zeros and appends ?table=01. The checked-in Table 01 poster points to https://bistro-menu-deploy.vercel.app/?table=01. Regenerate it if the deployment URL changes.

## Print production

The poster is A4 portrait, 210 × 297 mm, with vector artwork and a cream background. Print at actual size on A4 with no scaling. Use a printer capable of the chosen margins or trim a larger sheet to A4. The SVG uses system serif and sans-serif fonts. For commercial production, confirm the fonts in the print application and convert text to outlines if required by the printer. Arrange bleed and color conversion with the print shop if needed. The supplied SVG uses RGB colors.

The QR uses Model 2 version 6, error correction H, a uniform 41 × 41 module grid and a four-module cream quiet zone. Gold outlines accent the dark finder centers. The small phone and cutlery badge is centered below the quiet zone so the data grid remains intact. The standalone QR SVG can be placed in another template without cropping its quiet zone.

Print one proof at the intended size and scan it with multiple iOS and Android cameras under normal table lighting. Confirm the URL and table number, then check the final stock and finish for glare. The automated test verifies the encoded bytes and Reed–Solomon parity. It cannot certify a physical print or camera scan.

## Orders and service

The static app keeps the bag in memory for the current page session. Send Order to Table, Call Server and Request Bill show a ticket that guests can present to staff. Show Order Summary to Server opens a full order ticket. No request is transmitted to a point-of-sale system. For electronic delivery, connect these actions to the restaurant's order and service backend before advertising electronic submission.

## Checks

```powershell
npm test
```

The tests validate menu data, decode generated QR matrices, check error-correction parity, and exercise table context, filtering and order totals in a DOM harness. Also test the deployed site on real phones, including keyboard and screen-reader navigation, offline reload, and copy buttons.
