# Feen (فين؟)

"Feen" means "where?" in Egyptian Arabic. It's a guide for tourists in Egypt: places, events, activities, hotels and gyms, city by city.

**Live site:** https://alienedam.github.io/feen/

Early version. Event dates, prices and opening times can change, so check with the venue before you go.

## Run it

Plain HTML, CSS and JavaScript, with no build step:

```
python -m http.server 4174 --bind 127.0.0.1
```

Then open http://localhost:4174.

## Edit the listings

Everything is in `data.js`.

- Each listing links to its source in `src`, with the date it was read in `checked`.
- No `checked` on an event means its details came from search results only.
- Event `status` is `confirmed`, `moon` (set by the lunar calendar) or `check` (confirm with the venue).
- For gyms, `price` is recent and `was` is an old price, shown as one.
- Leave a field out if you don't know it. Don't guess.

## Credits

Photos come from Wikimedia Commons under their own licences, listed on the site's photo credits page. Maps use Leaflet and OpenStreetMap. Fonts are Rakkas and Readex Pro from Google Fonts.
