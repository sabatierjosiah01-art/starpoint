# Starpoint

Point your phone at the sky and tap a star, planet, the Moon, a satellite or a galaxy to see what it is.

**Open it:** https://sabatierjosiah01-art.github.io/starpoint/

Open it on your phone, tap **Start pointing**, and allow motion and location access.
Add it to your home screen and it works offline, full screen, like an app.
Without motion sensors (on a computer, say) you drag to look around and pinch or scroll to zoom.

## What it does
- 2,879 stars, 88 constellations with lines and pictures, and 109 Messier objects (galaxies, nebulae and star clusters)
- The Sun, Moon and planets, worked out for your time and place
- The ISS, Tiangong and about 150 bright satellites, with upcoming visible passes
- **Tonight**: a cloud forecast for your spot, plus the Moon, planets, space station passes, meteor showers and showpiece objects worth seeing, with the best time for each
- **Line up the map**: tap a star you know, aim at the real one and lock it in to correct the compass
- Jupiter's four big moons and six of Saturn's, in their real positions: zoom in on either planet to see them
- Camera view: pinch until the dots sit on the real stars
- Red night-vision mode, search, and a time control

## Files
- `index.html`: the app
- `astro.js`: positions of the Sun, Moon and planets, precession, rise and set times
- `data.json`: stars, Messier objects, constellation figures, picture anchors and moon orbits
- `art/`: constellation pictures
- `tles.txt`: satellite orbits, refreshed daily by `.github/workflows/satellites.yml`
- `sw.js`, `manifest.webmanifest`, `icons/`: offline use and home-screen install

## Credits
- Stars: [HYG Database](https://github.com/astronexus/HYG-Database) v4.1, CC BY-SA 4.0
- Constellation figures: [Stellarium](https://stellarium.org) modern sky culture, CC BY-SA 4.0
- Constellation pictures: Stellarium (Johan Meuris), Free Art License
- Satellite orbits: [CelesTrak](https://celestrak.org)
- Cloud forecast: [Open-Meteo](https://open-meteo.com), CC BY 4.0. The app sends your location, rounded to about 10 km, to Open-Meteo for this; it can be turned off in settings
- Moon orbits of Jupiter and Saturn: fitted to [PyEphem](https://rhodesmill.org/pyephem/) positions for 2024–2032 (accurate to about 1.5 arcseconds)
- Orbit calculations: [satellite.js](https://github.com/shashwatak/satellite-js), MIT
