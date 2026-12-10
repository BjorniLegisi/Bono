/* Writing pad — Start-up. Loaded last. */

load();
var l0 = live();
if (!l0.length) add();
else select(l0[0].id, false);
setTimeout(cleanupPhotos, 3000);
