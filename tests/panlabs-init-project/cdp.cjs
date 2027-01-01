// The browser driver these tests use: the copy the skill ships, which its render check drives Chrome with. It is kept identical
// to the driver of the panlabs-presentation-builder skill. Point PL_CDP at another copy to try one.
const path = require('path');
module.exports = require(process.env.PL_CDP || path.join(__dirname, '..', '..', 'skills', 'panlabs-init-project', 'scripts', 'cdp.cjs'));
