# Shahrah N35

A concept site for a supercar that does not exist, on a road that does. Start the engine, open the doors, look under the painted bonnet, then drive the Karakoram Highway from the Attabad tunnels to Khunjerab Pass and home in the dark.

Live: https://shahrah-n35.vercel.app

Design and build: Muhammad Aawaiz Ijaz

## How it works

Plain HTML, CSS and JavaScript. No framework and no build step: open the folder with any static server.

| File | Job |
|---|---|
| `js/scene.js`, `js/shade.js` | WebGL2 renderer written for this car: clear-coat paint, mirrored strip lights, wet floor, soft shadows |
| `js/road.js` | Tunnel, road, trees, mountains, day, dusk and night |
| `js/shots.js` | Every camera position, wide and tall screens |
| `js/sound.js` | Engine, rev limiter, turbos, tunnel echo, wind and doors with Web Audio. The flames follow the same clock as the bangs |
| `js/app.js` | Scroll, gear-lever menu, gearbox and rev counter, build-your-own, booking |

While something moves, slower computers draw fewer pixels. When the picture stands still it is redrawn at full size, 24 times, for clean edges.

## Credits

- Car body: "Car Concept" by Eric Chadwick, Darmstadt Graphics Group, after Unity Fan's Free Concept Car 004, from the Khronos glTF Sample Assets, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: new engine, grille, lettering, tyres, plate, paint and painted bonnet; the original logos were removed.
- Photos (Unsplash): Muhammad Asif, Abdul Rafay, Hussain Ali, Hasnain Ayaz, Ahmed Raza.
- Sound: a 4.0-litre twin-turbo flat-plane V8 built and run in [engine-sim](https://github.com/ange-yaghi/engine-sim) by Ange Yaghi, MIT, then recorded and mixed for this site. The start-up is cut from V8 loops by CryHam (made with engine-sim, CC BY 4.0) and a Chrysler V8 recorded by lonemonk on Freesound (CC BY). Turbos, starter, doors, wind and echo made for it too.
- Studio light: Poly Haven, CC0. Type: Overpass and Noto Nastaliq Urdu, SIL Open Font License.
- Mesh decoder: meshoptimizer by Arseny Kapoulkine, MIT.

The company, the car, its figures and its prices are invented. Nothing on the site can be ordered.
