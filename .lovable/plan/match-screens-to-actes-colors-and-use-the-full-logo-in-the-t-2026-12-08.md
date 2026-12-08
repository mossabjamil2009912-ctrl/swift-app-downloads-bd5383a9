# Match screens to ACTES colors and use the full logo in the top bar

## What changes
1. **Colors on all screens:** match the ACTES logo you sent. The main color is the logo's red, and the dark color is its charcoal gray, replacing the current navy blue.
   - Headings, icons, the bottom bar, selected tabs and dark cards switch from navy to charcoal gray.
   - Main buttons and highlights stay red.
   - The green on "Energy solutions" buttons becomes red or gray, so the screens use only the two ACTES colors plus white.
   - Dark mode gets the same red and gray, adjusted so text stays readable.
2. **Top-bar logo:** replace the "A" in the blue circle beside "مرحباً بك" with the ACTES logo, using the version you sent with the white background removed. The circle is dropped so the full logo shows clearly.

## What stays the same
- Content, pages, product images and features.
- The share preview and app icons.

## Checks
- On phone and desktop: the logo shows clearly in the top bar, and text stays readable on every main screen (home, quote request, energy solutions, orders, settings).

## Technical details
- Update the color values in `src/styles.css` (`--navy`, `--navy-soft`, `--energy`, `--foreground`, `--secondary`, `--accent` and the dark-mode equivalents). Components already use these values, so most screens change without editing each one.
- Remove the background from the new image, upload it as an asset, and replace `actesAvatar` in `TopBar` inside `src/routes/index.tsx` with `h-9 w-auto` sizing, without the `bg-navy` circle.
