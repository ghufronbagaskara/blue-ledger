# Image assets

`s-*.png` are the project's curated screen visuals, localized from the original
Google Stitch design CDN (`lh3.googleusercontent.com/aida-public/…`) so the app
ships with offline, non-expiring assets instead of hotlinking temporary URLs.
Filenames are `s-<sha1-prefix>.png` of the source URL (stable, dedup-safe).

To refresh or swap an image: replace the file in place (same name) or add a new
one and update the `/img/...` reference in the page. ~12 images, reused across
screens by design — not a per-project asset pipeline.
