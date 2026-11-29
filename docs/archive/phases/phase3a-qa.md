# Phase 3A: UI review and browser QA checklist

> Historical record preserved from an earlier milestone. Its test counts, pending items, and execution instructions describe that milestone, not current authorization or deployment status. See the [documentation index](../../README.md) and [production release record](../../production-release-report.md). Do not replay database setup or migrations from this archive.

## What was checked

Source review covered every storefront page, navigation, product cards, cart/wishlist buttons, reviews, checkout, global CSS and the root layout.

Confirmed source issues and changes:

- Navigation links, wishlist hearts, cart controls and review actions had small touch areas. Their controls now have a minimum height of 44 CSS pixels; icon buttons are also 44 pixels wide.
- Small white text on the original pink button background (`#C76E8B`) had a calculated contrast of 3.48:1. Buttons now use the existing darker rose (`#A94D6B`), giving white text 5.30:1. Pink text and secondary gray text were darkened too. These are color calculations, not a complete browser contrast audit.
- The hero switched to two columns at tablet width while retaining large text and padding. It now stacks until 1024px and uses smaller text/padding on phones.
- Product details added margin both outside and inside the purchase controls. The duplicate margin was removed, and Add to Cart now matches the wishlist button's full width.
- Long names in cart, orders and reviews could compete with fixed controls or prices. Flexible text now shrinks and wraps while amounts stay together.
- Shop and wishlist product headings skipped a heading level. Hidden section headings now provide the missing level. The footer brand is ordinary text rather than an unrelated heading.
- Review errors were visible but not associated with the edit textarea. Its description now includes the error message. The rating-button group also has a visible associated label.
- Hover effects did not respect reduced-motion preferences. CSS now suppresses them when reduced motion is requested.

Product data, images, storage helpers, validators, contexts and order schema were not changed. No customer browser storage was accessed or cleared.

## Browser status

**Real-browser testing was NOT performed.** Starting the local server failed with:

```text
listen EPERM: operation not permitted 127.0.0.1:3100
```

No browser screenshots, console results, rendered overflow measurements, keyboard observations or screen-reader results were collected. Regression tests simulate component handlers and storage; they do not demonstrate browser behavior.

| Width | Browser status |
| --- | --- |
| 375px | Not tested |
| 390px | Not tested |
| 768px | Not tested |
| 1024px | Not tested |
| 1440px | Not tested |

## Manual Chrome checklist for Mac

1. In Terminal, from the project folder, run `npm run dev -- --webpack --hostname 127.0.0.1 --port 3100`. In Chrome, open a **Guest window** and visit `http://127.0.0.1:3100`. Keep all test tabs in that guest session so normal-profile customer data stays untouched.
2. Open DevTools with **Command–Option–I**, then toggle the device toolbar with **Command–Shift–M**. Select Responsive and test **375, 390, 768, 1024 and 1440px** widths. Check every page for sideways scrolling, clipped focus rings, wrapping, overlapping cards, and readable labels. Test the longest product name and a long review name/comment.
3. Follow Home, Shop, Orders, Wishlist and Cart links. Check the hero, category links, featured/best-seller grids and footer. The mobile navigation is visible and wraps; there is no hidden hamburger menu.
4. Search for `COSRX`, select categories, try both price sorts, and clear filters. Search for a nonexistent product and use the empty-state reset button. Confirm the result count and products agree.
5. Open product details and related products. Check images and descriptions. Add two products, change quantities, remove one, and check the subtotal and navbar count. Add/remove wishlist products from both cards and the wishlist page.
6. Submit an empty checkout form. Confirm that the first invalid field receives focus and errors appear next to fields. Test whitespace-only values, an invalid email, a short phone number and an invalid postal code. Correct them and confirm the messages clear. Use made-up customer details such as `Demo Student`, `demo@example.com`, `+66 81 234 5678`, `12 Demo Street`, `Bangkok`, `10200`.
7. Place a demo order. Check the saving state, a single order confirmation, correct quantities/total, cleared cart and retained order history. Confirm the page says that no real payment was processed. Reload the history page.
8. Submit a review, change its rating/comment and save. Check the displayed average and count. Start another edit and cancel: the saved text must stay unchanged. Delete the review and check the updated rating/count. Confirm a product page has only one reviews section.
9. For conflicts, create a review and open the same product in **two tabs in the same Guest window**. Begin editing in Tab A; edit/save in Tab B. Return to A: the draft should remain, a conflict should appear and saving should be blocked. Use **Load latest version**, edit again and save. Repeat with deletion in B; A must not recreate the deleted review.
10. Use **Tab / Shift–Tab**, **Enter** and **Space** to reach and operate navigation, hearts, quantity controls, rating buttons and forms. Check visible focus and that editing focuses the comment. Enable Chrome's keyboard-navigation setting if Tab does not reach links. Test 200% browser zoom and macOS Reduce Motion as well.
11. Keep the DevTools Console open through the flows. Record errors, failed image requests, hydration messages and the route/width where they occur. Confirm cart, wishlist and reviews survive refresh within the Guest session. Do not clear normal-profile storage.

Complete the visual, keyboard and two-tab checks before claiming browser QA or accessibility conformance. Country-specific address validation and verified contact details remain outside this phase.
