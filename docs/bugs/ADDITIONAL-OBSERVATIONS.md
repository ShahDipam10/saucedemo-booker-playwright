# Additional confirmed observations (problem_user)

The brief asks for two distinct findings; those are `BUG-001` and `BUG-002`. While exploring, three more
`problem_user` defects were confirmed (3/3 runs each). They are listed here, briefly, rather than padded into full
reports. All are automated as `test.fail()` checks in `tests/exploratory/known-defects.spec.ts`.

| ID    | Observation (problem_user only)                                                                                                                                         | Severity | Evidence                                 |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------- |
| OBS-1 | All six products show the **same** placeholder dog photo (`sl-404-*.jpg`) instead of their own images. `standard_user` has six different images.                        | Medium   | `evidence/obs-1-identical-images.png`    |
| OBS-2 | **Sorting does nothing.** Choosing Price low-high / high-low or Z-A leaves the A-Z order, and the dropdown snaps back to "Name (A to Z)".                               | High     | `evidence/obs-2-sort-lohi-no-effect.png` |
| OBS-3 | **3 of 6 "Add to cart" buttons do nothing**: Bolt T-Shirt, Fleece Jacket and Test.allTheThings() T-Shirt never change to "Remove" and the badge ends at 3 instead of 6. | High     | `evidence/obs-3-add-to-cart-partial.png` |

Reproduction for each: log in as `problem_user`, open the products page, then (OBS-1) look at the images,
(OBS-2) pick a sort option, (OBS-3) click Add to cart on every product.

## Things checked and NOT reported as defects

- `performance_glitch_user` add-to-cart, cart, checkout, finish: functionally correct and fast.
- `locked_out_user` message and `Epic sadface` wording: consistent and clear.
- Tax is 8% of the item total, rounded to the nearest cent (verified on 1-, 2- and 6-item orders).
