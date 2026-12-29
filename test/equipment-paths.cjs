const path = require('node:path');

// Next coverage must exercise the consumer's copied equipment source.
const equipment = process.env.FBP_NEXT_APP
  ? path.join(process.env.FBP_NEXT_APP, 'lib/equipment-source')
  : path.resolve('examples/durable/equipment');

module.exports = {equipment};
