# Updraft

A flying game for your browser, in the spirit of the classic flight school games. Take a hang glider, jet pack, gyrocopter, seaplane or stunt plane over eight islands. Follow a story, earn your badges, race your rivals, or just explore.

![A hang glider over Isla Marisol](docs/glider.jpg)

![An air race through a river canyon against five rival biplanes](docs/air-race.jpg)

![The archipelago by day and at sunset, a volcano with running lava, and an air race past the aqueduct](docs/archipelago.jpg)

![A humpback whale leaping out of the sea off Isla Marisol](docs/humpback.jpg)

![A junk with patched sails off Mikazuki](docs/junk-boats.jpg)

![Coral reefs, a glowing sea at night, a storm, and a scene from the story](docs/nights-storms-reefs.jpg)

![Clouds over Isla Marisol by day and at sunset](docs/new-clouds.jpg)

![The pyramid, floating ruins and lagoon of Isla Ixkaan, with the seaplane and gyrocopter](docs/islands.jpg)

## Play

**[Play in your browser](https://maw529.github.io/Updraft/)**

Or download it to play offline:

1. Open [Updraft.html](Updraft.html) and press the **Download raw file** button (the arrow at the top right of the file).
2. Open the downloaded file in Chrome or Edge.

The whole game is that one file, about 12 MB. There is nothing to install, and your progress is saved in your browser. If the game drops below 20 frames a second for more than 2 seconds, it makes the picture less sharp by itself to keep up. You can also choose a lower picture quality in Settings, or change shadows, resolution and more one by one under Fine-tune graphics. On a strong graphics card, try the top level, Ultra+.

## What's in it

- **The Lantern Road:** a story in 20 flights, with a mystery underneath
- **Three difficulty levels:** Relaxed, Standard and Ace, which you can change at any time in Settings
- **Flight school:** tests for the hang glider, jet pack, gyrocopter and seaplane, each scored out of 100
- **Air races:** five courses against five rivals, and three championships
- **Stunts:** loops, rolls and combos with smoke trails, and a 90 second stunt show on each island
- **Bonus games:** skydiving, cannonball and spring boots
- **Free flight:** one sea you can cross from island to island, with moving weather, days that turn to night, coral reefs, caves and secrets to find. Pause to change rides without losing your place
- **Today's flight:** a new course every day
- **Eight islands:** Isla Marisol, Frosthollow, Mikazuki, Little Nation, Isla Ixkaan, Lantern Shoals, Cinder and The Aerie
- **Extras:** a pilot creator, film replays, photo mode and a flying club that grows as you earn badges

## Controls

| | Keyboard | Controller |
|---|---|---|
| Steer | WASD or arrow keys | Left stick |
| Main action (throttle up, strong jet, flare, flap) | Space | A |
| Second action (throttle down, weak jet, brake) | Shift | B |
| Special (hover, soft dart, drop water, camera, hold to roll) | F | Right trigger |
| Change view | V | Y |
| Sea chart, in Free flight | M | D-pad down |
| Photo mode | P | D-pad up |
| Restart | R | Back |
| Pause | Esc | Start |
| Show the frame rate (also in Settings) | ` | |

In the stunt plane, hold F or the right trigger and push sideways to roll freely, and pull all the way back to loop.

The game shows the controls for each vehicle as you fly. On a touch screen, a stick and buttons appear by themselves.

![The stunt plane about to fly under a red suspension bridge](docs/stunt-plane-bridge.jpg)

![Touch controls and the main menu](docs/touch-controls.jpg)

![A pilot in a leather jacket and goggles, up close](docs/pilot.jpg)

## What's new

See the [change log](CHANGELOG.md).

## Build it yourself

With [Node.js](https://nodejs.org) installed:

```
cd source
npm install
node build.mjs
```

The game is written to `source/dist/Updraft.html`. The scripts in `source/test` and `source/tools` are the ones used during development, and many expect the source to be in `/home/user/game`.

## Credits

Updraft's islands, characters and names are original. It is built with [three.js](https://threejs.org) (MIT), tree shapes and textures from ez-tree by Daniel Greenheck (MIT), textures from Poly Haven and ambientCG (CC0), recorded sounds from the Fast Motion SFX pack (CC0), people shaped from the MakeHuman base mesh by Data Collection AB, Joel Palmius and Jonas Hauquier (CC0), and the fonts Dela Gothic One and Bricolage Grotesque (SIL Open Font License).

Details are in [source/assets/CREDITS.md](source/assets/CREDITS.md), and the licence texts are in [licenses](licenses).
