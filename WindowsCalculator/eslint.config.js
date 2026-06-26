"use strict";

const tsParser = require("@typescript-eslint/parser");

module.exports = [
  {
    files: ["**/*.ts"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2018,
        sourceType: "module"
      }
    },
    rules: {
      "no-unused-vars": "warn"
    }
  }
];
