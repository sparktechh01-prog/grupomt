// Used only by Jest, to transpile ESM-only dependencies (e.g. better-auth's
// `.mjs` subpath exports) down to CommonJS so ts-jest's test runtime can
// require() them. Not used by `nest build` (tsc) or the runtime app.
module.exports = {
  presets: [['@babel/preset-env', { targets: { node: 'current' } }]],
};
