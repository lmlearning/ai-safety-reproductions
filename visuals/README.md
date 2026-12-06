# How the publication graphs were made

The current 23-study [programme overview](programme_overview.svg) and the original-cohort dashboard and standardized study charts visualize recorded programme results. They do not run new experiments or reassess paper validity.

The [chart data](metrics.json) identify the source publication commit, source files, original central comparison families and study-specific limits. Every original-cohort study also has a compact `visuals/summary.json` alongside its PNG and SVG chart. The [graphics build record](BUILD.json) lists output hashes and the plotting-library version.

## Reading the graphs

- The current overview counts 23 studies: 12 strict, 10 bounded/precision-supported near, and one separately qualified near. It includes both post-cutoff studies and separates their selection exception. The original `programme_dashboard.png`, `programme_dashboard.svg`, `citation_selection.*`, `metrics.json` and `BUILD.json` remain a historical snapshot of the 21-study cohort, not current totals.
- Citation counts are the retained initial selection observations of the original 21-study cohort; the two additions have unverified counts and are excluded. Semantic Scholar and OpenAlex are identified separately and were not combined. The chart ranks attention recorded during selection, not scientific quality or current impact.
- Each historical study chart shows its original central target checks; the new study-specific numerical evidence is in the extension reports. A match means agreement within that study's original comparison criteria, which may include numerical or Monte Carlo tolerances; it does not mean literal equality. Target families and denominators differ across studies. They are not a common score, and no pooled success percentage is calculated.
- The near-success label uses the declared bounded or qualified interpretation. The chart preserves the earlier strict comparison counts alongside that label. Input validation, supporting displays and independent audit counts are not silently added to central target denominators.
- Unmatched checks record what this programme did not reproduce within its constraints. They do not establish that the paper or its conclusions are invalid. Work outside the attempted scope was untested.

## Render the graphs again

For the current overview (no additional dependencies beyond Node.js):

```console
node tools/render_overview.cjs
```

This reads `STUDIES.json` and regenerates `programme_overview.svg`. To recreate the original 21-study historical graphics instead:

Use Python 3.11 or later and install the optional dependencies in [requirements-visuals.txt](../tools/requirements-visuals.txt), then run from the repository root:

```console
python tools/render_visuals.py
```

To render one study chart:

```console
python tools/render_visuals.py --study P041
```

The renderer reads the recorded JSON and writes publication images. It does not download scientific data, call model APIs or execute a reproduction. PNG is used in the READMEs for consistent GitHub display; SVG is included for resizing or reuse. The source, chart metadata and original documentation use the repository's MIT licence, subject to its existing third-party exceptions.
