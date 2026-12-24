# Sternenhexe Tanith

A vertical shoot-'em-up for the browser. Tanith, a star witch on a gnarled broom, flies through a dying country towards the last knight still keeping an oath nobody remembers.

**[Play it here](https://karl2018.github.io/Sternenhexe-Tanith/)** on a computer, phone or tablet. Nothing to install.

![Tanith between lanes of fire and ice, beneath a dragon that is half burning and half frozen](docs/screenshot.png)

Tanith always wears either fire or ice. She shoots bolts of that element, and her shield drinks enemy shots of it to fill the Arcane meter. A shot of the other element costs a life. Her bolts do double damage to enemies of the opposite element, so the safest shield is rarely the strongest weapon. Switch at the right moment, drink as much as you can, then let it all go in an Arcane Burst: a limited volley of violet homing bolts.

- Four stages, each with its own ideas and a boss, then an ending
- Easy, Normal and Hard change how many shots there are and how fast they fly
- Fire is always a round teardrop and ice an angular shard, so colour is never the only clue
- Every picture is drawn in code and every sound is synthesised; there are no image or audio assets

## Controls

| | Keyboard | Gamepad (Xbox names) | Touch |
|---|---|---|---|
| Move | Arrows or WASD | Stick or D-pad | Drag anywhere |
| Shoot | Hold Z or J | Hold A | Automatic |
| Switch shield | X or K | X or RB | Flame and ice button |
| Arcane Burst | C or L | Y or B | Star button |
| Focus (slower, shows the hitbox) | Hold Shift | Hold LB or a trigger | Hold a second finger down |
| Pause | Esc or P | Start | Pause button |

An Arcane Burst needs at least 20% of the meter, and a fuller meter fires more bolts. Branches, walls, lightning and steel hurt through either shield.

**Options:** sound and music volume, screen shake, less flashing (steadier lightning, no white flashes), and which side the touch buttons sit on. Options and high scores are saved in your browser.

If a gamepad gives no sound, press a key or click once. Browsers keep pages silent until then.

## Run it locally

There is no build step, but browsers only load JavaScript modules from a web server, so opening `index.html` directly will not work. From this folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## Tests

These need Node.js 22 or later and no packages. A bot plays every stage and every boss attack, and must get through without a hit or a Burst.

```bash
node --test "tests/*.test.mjs"
```

To test one stage and difficulty:

```bash
STAGE=2 DIFF=hard node --test tests/fairness.test.mjs
```

## For tinkerers

Every balance value is in [`js/config.js`](js/config.js). Add `?debug=1` to the address for stage select, invincibility, hitboxes and a frame counter; the keys are listed on screen. Debug runs do not enter the high scores.
