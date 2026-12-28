# eDNA dashboard: working example

A small working example by ChiResearch Technologies, LLC. It shows how non-technical staff could upload environmental DNA results from Excel, have mistakes caught in plain language, and see the results on a map and in charts.

**Open it:** https://chiresearchai.github.io/dna-dashboard-demo/

**Test it yourself:** https://chiresearchai.github.io/dna-dashboard-demo/try.html has a correct file, 40 broken files, a sample backup, a short guide and a scorecard.

**Second example:** https://chiresearchai.github.io/dna-dashboard-demo/harbor.html reads another laboratory's file, from Boston Harbor, Massachusetts.

## What it is, and is not

- It is a working example, not a finished or deployed system. It has no sign-in and no scheduled backup.
- It is not a website of, and is not endorsed by, any Tribe or agency. It holds no Tribal data.
- Changes stay in your own browser. Nothing you upload is sent anywhere.

## Data

U.S. Geological Survey, eDNA observations of marine fish, coastal New Jersey, 2019. Published through the Ocean Biodiversity Information System, dataset `fe2ed263-2b21-47d7-a79f-f9b911132398`, released under CC0. The source has no percent-match values, and the page says "not in source" where one would appear.

The second example uses the U.S. Geological Survey data release for the Boston Harbor Islands, 2023, https://doi.org/10.5066/P1TNRR6Z, also CC0. The file is in `source/harbor/`, and `node harbor.js <folder>` builds the page from it.

## Source

The page is one file, `index.html`. The code that builds it is in `source/`, and the upload checks are in `source/src/checks.js`. The tests break a correct file in 40 ways and confirm that each one is stopped.

The four measures on the Charts page were compared with [vegan](https://cran.r-project.org/package=vegan), an independent R package for community ecology, for all 4 trips and 34 sites. All 152 values matched. To repeat it, run `node test/export-measures.js m.json` and then `Rscript test/check-measures.R m.json` in `source/`.

The test kit is built by `node kit.js <folder>`, which reads every broken file back and checks the message it gets. `test/kit.js` runs the kit in a browser, and `test/restricted.js` checks that a restricted site does not show on any page or in any download.
