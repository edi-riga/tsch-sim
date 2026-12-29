/*
 * ESLint configuration. Run from the repository root with:
 *
 *     npx eslint@10
 *
 * Only a small set of rules is enabled on purpose.
 */

export default [
    {
        ignores: [
            "results/**",
            "tests/*/results/**",
            /* third-party code */
            "source/jsonlint.js",
            "web/font-awesome/**",
        ],
    },
    {
        files: ["**/*.js", "**/*.mjs"],
        rules: {
            /* use === and !==; `x == null` is allowed as a check for both null and undefined */
            "eqeqeq": ["error", "always", {"null": "ignore"}],
        },
    },
    {
        /* CommonJS; also user scripts (SIMULATION_SCRIPT_FILE), which are function bodies that end with a top-level `return` */
        files: ["source/expose.js", "examples/**/*.js", "tests/**/*.js"],
        languageOptions: {
            sourceType: "commonjs",
        },
    },
    {
        /* browser scripts of the web interface */
        files: ["web/js/**/*.js"],
        languageOptions: {
            sourceType: "script",
        },
    },
];
