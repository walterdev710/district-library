// Babel is used only by Jest, to run the ES modules of the app in Node.
module.exports = {
  presets: [['@babel/preset-env', { targets: { node: 'current' } }]],
};
