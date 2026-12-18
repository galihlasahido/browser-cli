# Regression suite example

A small login form and a filterable table, checked end to end with `browser test` and `browser expect`. It shows how to write regression cases as shell scripts, and the negative cases prove that the assertions catch real mistakes.

```sh
examples/regression/run.sh            # uses `browser` from PATH
BROWSER_BIN=dist/darwin-arm64/browser examples/regression/run.sh
```

`run.sh` serves `site/` on `127.0.0.1:8790` (`PORT` overrides), keeps its own `AGENTS_HOME` under `keluaran/` so nothing touches your profiles, creates a headless Chrome profile there, and runs:

- `cases/`: scripts that must pass. They cover field validation messages, a submit button that stays disabled until the form is filled, login success and failure, a checkbox, a filtered table with its counts, a check that the page logs no errors (`expect --no-console-errors`), and a phone-size layout with a screenshot.
- `cases-negatif/`: scripts that must fail. They check that a missing text, a wrong field value and a page that logs an error are all reported. The run exits 2 if any of them passes.

`keluaran/hasil.xml` is a JUnit report of the positive cases. `WORKERS` (default 2) and `RETRIES` (default 1) control the run.

Each script sources `lib.sh`, which gives it `buka <page>`, `masuk_sebagai <email> <password>` and `kirim_form`. `browser test` gives every script its own task, so scripts can run side by side in the same browser.
