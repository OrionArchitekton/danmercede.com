---
title: "How Do You Keep a CI Linter Honest About Its Exit Codes?"
slug: keep-ci-linter-exit-codes-honest
date: 2026-12-31
automated: true
source: https://github.com/OrionArchitekton/schemafit/pull/14
category: Developer Tools
description: "Lessons from the schemafit 0.6.1 fixes: separate bad input from bad schemas, check each input once, and prove a faster rewrite changes nothing."
lead: "A CI linter is only useful if you can trust its exit code. These are the checks I would put on any lint tool that gates a build, using real fixes from schemafit, an open source JSON Schema linter."
---

A linter that crashes and a linter that finds an error can look the same to your build. Worse, a linter can be told about a failure and still exit 0. I maintain [schemafit](https://github.com/OrionArchitekton/schemafit), which checks JSON Schemas against the published structured-output rules of five LLM providers, and its latest release fixed both problems.

My position is simple: treat the exit code as a public API. Give every value one meaning, test it, and make any script that wraps the tool check it too.

## What should each exit code of a CI linter mean?

As of schemafit 0.6.1, released 2026-12-29, exit code 0 means no errors, 1 means the schema has at least one error, and 2 means the input could not be read. You need that third value, because a broken file and a broken schema have different causes and need different fixes.

These are the commands whose exit codes your build sees:

```bash
# Lint one schema against several providers (exit 1 if any error):
schemafit lint my-schema.json --provider openai,anthropic,gemini,mistral,cohere

# Also fail on warnings (e.g. Gemini $ref recursion risk):
schemafit lint my-schema.json --provider gemini --strict
```

Before this release, a file that was not UTF-8 ended in a traceback and exit code 1. So the build failed, which sounds fine, but it failed with the code that says "your schema has an error". You would go and read the schema when the problem was the encoding of the file.

The fix is to name every exception that means "I could not read this" in one place, and to send all of them down the same path:

```python
_UNREADABLE = (OSError, json.JSONDecodeError, UnicodeDecodeError)
```

Both `lint` and `repair` now catch that tuple, print a clear message and return 2. If you own a lint tool, look for the exceptions your loader can raise and check that each one lands on the right code. An uncaught Python exception exits 1, so if 1 also means "findings", you have two meanings on one number.

## How can a duplicate argument hide a failure?

In schemafit 0.6.0, naming a provider twice with live verification on could exit 0 after a refusal. Each provider was asked twice, and the second answer replaced the first. If the first answer was a refusal and the second was not, the refusal disappeared from the report and the build passed.

The input that triggers it is as small as `--provider anthropic,anthropic`. You may never type that by hand, but a CI file that joins two lists can produce it.

The cause is a common one: results were stored in a dictionary keyed by provider, while the loop ran over a list that could repeat. The last write wins, and nothing reports the loss. The fix removes duplicates before any work starts, and it keeps the order you gave:

```python
    provs = list(dict.fromkeys(p.strip() for p in spec.split(",") if p.strip()))
```

File paths get the same treatment, and the comment in the code gives the reason:

```python
    paths = list(dict.fromkeys(args.schemas))  # asking twice could give two answers
```

For a purely static check, running twice only wastes time, because the same input gives the same answer. Once a check calls something outside your process, two runs can disagree. So if your tool collects results in a map, either make the keys unique up front or make a second write to the same key an error.

## Why should a linter read standard input as strict UTF-8?

Until schemafit 0.6.1, broken text on standard input could pass through unnoticed in a C locale, which many containers use. Python sets up standard input from the locale, so the same bytes could behave differently on your laptop and in CI. Reading strict UTF-8 everywhere removes that difference and turns bad bytes into a clear error.

The change is a few lines in the loader:

```python
        if isinstance(sys.stdin, io.TextIOWrapper):
            sys.stdin.reconfigure(encoding="utf-8", errors="strict")
        return json.load(sys.stdin)
```

Files were already opened as UTF-8, so now both routes follow the same rule.

Output needs the opposite policy. A property name can hold a character that your terminal cannot show, and `lint` used to end in a traceback there. Now it writes the character as an escape. I think that split is right for most command line tools: be strict about what you read, because you are judging it, and be forgiving about what you print, because a display problem should never change the verdict.

## Why does the name of standard input matter in a SARIF report?

In reports from schemafit 0.6.0 and earlier, standard input was called `stdin`, which is also a valid file name. A finding from piped input and a finding from a file with that name could not be told apart. Since 0.6.1 the name is `<stdin>`, percent-encoded in the URI, so the two stay separate.

You can produce the report like this:

```bash
# SARIF 2.1.0 for GitHub code-scanning / the Security tab:
schemafit lint my-schema.json --provider openai,anthropic --format sarif > schemafit.sarif
```

This one can affect you when you upgrade. If you have a script that looks for `stdin` in a report, it has to look for the new name. It is a small fix, but report fields are an interface like exit codes are, so it leads the release description.

## How should a wrapper script check the linter it calls?

The schemafit benchmark script, as updated on 2026-12-29, accepts a result only if the report is about the file it asked for and the exit code agrees with the findings. If either check fails, it stops, prints no totals and exits 1. A wrapper that skips those checks can count a wrong result as a clean one.

These lines do the work:

```python
        if p.returncode not in (0, 1):  # 1 means that there are errors: a valid result
            raise ValueError(f"exit code {p.returncode}")
        ((name, entry),) = json.loads(p.stdout).items()
        if name != path:
            raise ValueError(f"the report is about {name!r}")
```

After that, the script counts the errors in the report and compares the count with the exit code. Exit code 0 with errors in the report is a contradiction, and so is exit code 1 without any. You have two sources for the same fact, so compare them.

The tests feed the script contradictory answers on purpose: an exit code of 0 with errors, an exit code of 1 without errors, and a report about another file. Each has to stop the run. If you wrap a linter in your own script, those three cases are a good place to start.

## How do you prove a faster rewrite gives the same results?

For schemafit 0.6.1, the schema and the full report were compared byte for byte between the old and new code: 691,205 outputs, no difference. The inputs were benchmark schemas, results of real schema generators, test fixtures and random schemas. Then mistakes were planted in the new code to confirm that the comparison could find them.

The rewrite was needed because `repair` had slowed down in the previous release. A chain of 800 definitions took about 5 seconds if it was not listed in order, and about a minute if it ended in something left for a person, such as an optional string with a `pattern`. Both now take 0.04 seconds.

There were two causes:

- For each place left for a person, the code collected everything that place leads to, and compared every step with every schema in the document. That grows with the third power of the number of definitions.
- The search for examples went over the whole document again for each few links of a chain that was not listed in order. That grows with the square.

The new code makes one pass for the first problem. For the second, it starts at the end of each chain and looks at a place again only because of a loop.

I would copy the planted mistakes before anything else here. A comparison that reports no difference is good news only if it can report one. Ten mistakes were planted, one at a time, and the comparison found each of them. One of the random generators also aims at the changed code, so the volume is not all spent on easy cases.

## How do you test for speed without a flaky build?

The schemafit 0.6.1 tests use two methods together: a time limit of half a second for 400 definitions, and a count of function calls for 100 and 200 definitions. The time limit reflects what a user feels. The call count is the same on every machine, so a slow CI runner cannot change it.

Run the new test against the old code as well. Three of the four timed cases fail on the previous release, and the fourth was never slow. If your regression test passes on the broken version, it is not testing the regression.

## What do these fixes not prove?

As of the 2026-12-29 release, no real provider has been asked: live verification is tested with simulated answers only. The static check follows published rules, so a pass means no error under those rules. It does not promise that a provider will accept the schema, and you should read the exit code with that limit in mind.

One slow case also remains. Many open objects that each have an `additionalProperties` of their own still grow with the square, though it takes 0.1 seconds for 800 definitions, so I would not hold a release for it.

If you want to apply this to your own tool, go in this order:

1. Write down what each exit code means, and give unreadable input its own value.
2. Remove duplicate inputs before you store results by key.
3. Set the input encoding yourself, and do not take it from the locale.
4. Make wrapper scripts compare the exit code with the report.
5. Before you trust a comparison, plant a mistake and check that it is found.

To see a working example first, install schemafit and run its offline self-check:

```bash
pip install schemafit     # Python 3.11+, zero runtime dependencies
schemafit demo            # offline self-check; ends with PROOF_OK
```
