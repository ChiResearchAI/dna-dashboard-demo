# Compares the dashboard's four measures with vegan, the standard R package for community ecology.
suppressMessages({library(vegan); library(jsonlite)})
j <- fromJSON(commandArgs(TRUE)[1], simplifyDataFrame = FALSE)
r <- do.call(rbind, lapply(j$recs, function(x) data.frame(sm = x$sm, sp = x$sp, reads = x$reads)))
worst <- 0; n <- 0
for (by in c("trip", "site")) for (i in seq_along(j[[by]]$groups)) {
  g <- j[[by]]$groups[[i]]; o <- j[[by]]$out[[i]]; ids <- unlist(g$samples)
  m <- matrix(0, length(ids), max(r$sp) + 1, dimnames = list(ids, NULL)); q <- r[r$sm %in% ids, ]
  for (k in seq_len(nrow(q))) m[q$sm[k], q$sp[k] + 1] <- m[q$sm[k], q$sp[k] + 1] + q$reads[k]
  eq <- if (nrow(m) == 1) specnumber(m)[[1]] else suppressWarnings(specaccum(m, method = "exact"))$richness[o$equalN]
  v <- c(kinds = specnumber(colSums(m))[[1]], equal = eq, average = mean(specnumber(m)), shannon = diversity(colSums(m), "shannon")[[1]])
  a <- c(o$kinds, o$equal, o$average, o$shannon); worst <- max(worst, abs(a - v)); n <- n + 4
  if (by == "trip") cat(o$key, "n =", o$n, "equalN =", o$equalN, "dashboard", round(a, 4), "| vegan", round(v, 4), "\n")
}
cat(n, "values compared with vegan", as.character(packageVersion("vegan")), "; largest difference", worst, "\n"); stopifnot(worst < 1e-6)
