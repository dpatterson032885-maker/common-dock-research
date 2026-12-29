# Project 963 Arcade

**[Download all the games as a ZIP](https://github.com/dpatterson032885-maker/common-dock-research/archive/refs/heads/arcade-v1.zip)** · **[Play in your browser](https://project963.dpatterson032885.chatgpt.site/#arcade)** · [MIT license](LICENSE)

[![Planet Trillion, a glowing world made of pixels](dist/client/trillion/cover.png)](https://project963.dpatterson032885.chatgpt.site/trillion/)

A pinball experiment turned into a whole arcade. Come dig a few pixels with Team Everyone, chase a ghost down a neon highway, or pick a game apart and make something new. The download includes eight games, two early prototypes, the artwork and audio, and the code for the online features.

**No setup for a quick game.** Pick a title to play online. For an offline game without a launcher, open `Planet_Trillion.html` in the extracted folder. For the whole lineup, follow [Playing from a local copy](#playing-from-a-local-copy).

| Game | What to play | Files |
| --- | --- | --- |
| [Planet Trillion](https://project963.dpatterson032885.chatgpt.site/trillion/) | Mine a trillion pixels together with team invites, chat, flags and orbital radio | [Source](dist/client/trillion/) |
| [Riftburn](https://project963.dpatterson032885.chatgpt.site/riftburn/) | Side-scrolling shooter with 9 sectors, 9 bosses, and a permanent Hangar | [Source](dist/client/riftburn/) |
| [Hyperway](https://project963.dpatterson032885.chatgpt.site/hyperway/) | Three cars, 14 point-to-point races and a shared champion ghost on each road | [Source](dist/client/hyperway/) |
| [Astral Echo](https://project963.dpatterson032885.chatgpt.site/astral-echo/) | Cosmic pinball with three-puck Arcade and an endless journey | [Source](dist/client/astral-echo/) |
| [Convergence](https://project963.dpatterson032885.chatgpt.site/astral-echo/convergence/) | Astral Echo’s four-player table, with four lanes and one shared center | [Source](dist/client/astral-echo/convergence/) |
| [Prism Siege](https://project963.dpatterson032885.chatgpt.site/prism-siege/) | Protect a corner fortress in a free-for-all or a two-versus-two match | [Source](dist/client/prism-siege/) |
| [The Last Lamplighters](https://project963.dpatterson032885.chatgpt.site/lamplighters/) | Choose a party of four and take on a turn-based adventure with 36 side quests | [Source](dist/client/lamplighters/) |
| [Vesperfall](https://project963.dpatterson032885.chatgpt.site/vesperfall/) | Explore twelve lands with a chain whip, returning to sealed paths with new powers | [Source](dist/client/vesperfall/) |

The first standalone builds of [Flux Puck](dist/client/prototypes/Flux_Puck.html) and [Astral Echo](dist/client/prototypes/Astral_Echo.html) are in [prototypes](dist/client/prototypes/). Download either HTML file and open it in a browser to play that early version.

## Playing from a local copy

1. Extract the ZIP. Open the folder containing `play.py`. If you cloned the main branch, it’s the `arcade` folder. Keep the files together so the games can find their shared fonts and code.
2. With Python 3.8 or newer installed, double-click **Play-Arcade.cmd** on Windows. On macOS or Linux, run `python3 play.py` from this folder.
3. The launcher opens [the game menu](http://127.0.0.1:8963/) on this computer. Keep the terminal window open until you finish. Press Ctrl+C to stop.

Local play has its own browser saves. Use the live links above to continue saves made on the site in the same browser and to use online rooms or shared scores. The local edition of Hyperway keeps ghosts on your device. Use Ghost Trial on the live site to challenge the current champion.

## Planet Trillion

Tap **Choose name** for a public nickname of up to 16 characters. You can change it later. Names may repeat. To continue on another device, open the live game in both browsers.

1. On the original browser, select **Link devices**, then **Get a code**. Your profile and flags will be saved on the game server.
2. On the other browser, choose **Link devices**, then **Enter a code** and type the four groups. The private code works once and expires in five minutes. Never post it in chat.
3. Choose **Resume last dig**. Devices share the nickname, personal total, team, Home, most recent dig and flags. Each accepted pixel still counts only once.

Existing miners remain separate. Use **Disconnect this browser** on the new browser to return to its previous miner. The original browser can disconnect all secondary devices. Link a replacement before clearing site data or giving up your old device. Losing access to every connected browser means the nickname alone cannot recover that profile. Private practice has no device linking.

Choose **Join a team** to join an existing group or type a new team name and tap **Start**. Your first dig for a new team sets its base. Open your team and choose **Invite friends** to copy a link. Friends can join or just visit. Solo digs also count toward Team Everyone.

Download [Planet_Trillion.html](Planet_Trillion.html?raw=true) and open it in a modern browser for private practice. This one file contains the game, music, fonts and art. It can be played without a server. The Python launcher also opens a practice world. Saves stay in browser storage when available. Public counters never include practice taps.

Drag the globe or use arrow keys to rotate. Tap to land. Pinch, use a mouse wheel or press + and − to zoom. Each tap or Space press removes one pixel at the selected depth. Dragging pans. Escape returns to orbit. The home button takes you to your first dig. Press F to save a named flag or visit a miner. The live game has six music choices, including Orbital Drift, Pixel Pulse and Dust at Dusk. The standalone HTML is an earlier practice edition with three music choices.

For a shared test on one computer, use Node.js 24 or later from the arcade folder. Run `node scripts/serve.cjs dist/server/index.js dist/client`. Open [Planet Trillion](http://127.0.0.1:4173/trillion/) in two separate browser profiles. This preview uses a temporary SQLite database and discards shared progress when the server stops. Other games’ online APIs are disabled on this test server.

The multiplayer version uses two million columns with five hundred thousand removable layers each. The server only records touched columns and awards credit for an exposed depth once. Personal totals use a miner ID. Each linked browser gets a separate revocable key. Teams have open membership, and the first dig establishes a base. The public view shows up to 40 recent miners and 50 chat messages. The rate limit is per miner and cannot guarantee human-only input. The tests cover concurrent taps in a local database. They do not establish a maximum number of simultaneous players on the site.

 Check the migration sequence before applying changes to an existing database.

## Flying in Riftburn

Use arrow keys or WASD to fly. Shift slows your ship for precise dodges. Guns fire automatically. Press X to switch weapons and Space to use a Nova. Use Esc to pause. With touch controls, drag anywhere to steer. The white dot at the center of your ship is the only vulnerable spot.

Each sector starts from a saved checkpoint. A defeat ends that run, but salvage and permanent Hangar purchases remain on this browser. Pick one temporary mod after each of the first eight bosses. Eclipse mode becomes available after the ninth.

## Make it yours

The games are editable HTML, CSS and JavaScript. Start the local launcher, change a file under [dist/client](dist/client/), save and refresh. There’s no front-end build step.

| First experiment | Where to look |
| --- | --- |
| Change the color of a mineral | Search for `const strata` in [Planet Trillion](dist/client/trillion/game.js). Keep the depths in ascending order. |
| Give your car a new paint job | The [Hyperway palette](dist/client/hyperway/cars.js) groups the shades for each car. |
| Rewrite the first letter | Find `const intro` in [The Last Lamplighters](dist/client/lamplighters/book.js). |
| Design a new boss attack | Look through [Riftburn’s patterns](dist/client/riftburn/barrage.js). |
| Tune the feel of a game | Try [Astral Echo](dist/client/astral-echo/table.js), [Convergence](dist/client/astral-echo/convergence/engine.js), [Prism Siege](dist/client/prism-siege/engine.js) or [Vesperfall](dist/client/vesperfall/play.js). |

If you’re using GitHub, fork the repository and work in the `arcade` folder on `main`. The ZIP is a snapshot of the first public release.

## Online features and tests

The Python launcher serves the browser games locally. To run your own online service, the [game worker](dist/server/index.js) expects a D1 database bound as `env.DB` and the contents of `dist/client` served by `env.ASSETS`. Use the [six SQL migrations](drizzle/) in numeric order on a fresh database. The worker handles room connections, scores, ghost replays, mining, chat and device linking. Use your own database and deployment settings. Live accounts, saved games, messages and keys stay out of the download.

From the folder containing `play.py`, run `node scripts/test.cjs` with Node.js 24 or later for the game and server checks. They use temporary test data and require no package installation. To check the unmodified files on a system with sha256sum, run `sha256sum -c SHA256SUMS.txt`.

## Sharing and commercial use

The [MIT license](LICENSE) covers the original game code, documentation, artwork and audio in this collection to the extent the contributors hold rights in them. You can use, modify, redistribute and sell copies. Include the copyright and license notice when sharing copies or substantial portions.

The bundled fonts keep their own [SIL Open Font License notices](THIRD_PARTY.md). Keep those notices with the fonts.
