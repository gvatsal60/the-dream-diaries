// ESLint flat config (required since ESLint v9).
// script.js is a plain browser script wrapped in an IIFE, not an ES module.
module.exports = [
  {
    files : [ "**/*.js" ],
    languageOptions : {
      ecmaVersion : 2022,
      sourceType : "script",
    },
    rules : {
      "no-unused-vars" : "warn",
      "eqeqeq" : "error",
    },
  },
];
