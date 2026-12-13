// Boot: start the paint loop, then either the title screen or a staged screenshot scene.
// Screenshot scenes (?shot=battle|map|reward|title) arrange real game states so the
// entry's screenshots are honest renders of the game itself.
import { startLoop, showTitle, stageShot } from './ui.js';

startLoop();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else showTitle();
