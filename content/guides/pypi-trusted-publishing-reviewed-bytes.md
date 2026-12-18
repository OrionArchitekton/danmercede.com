---
title: "How Do You Publish to PyPI Without Rebuilding What You Reviewed?"
slug: pypi-trusted-publishing-reviewed-bytes
date: 2026-12-17
automated: true
source: https://github.com/OrionArchitekton/orion-browser-oss/pull/18
category: Developer Tools
description: "Split a PyPI release into a credential-free build and a gated promotion, so Trusted Publishing uploads the exact files you reviewed."
lead: "Build once, review the files, then publish those same bytes. This guide walks through a two-workflow GitHub Actions setup where the job that can publish never builds anything."
---

Trusted Publishing removes the long-lived PyPI credential from your repository. It does not tell you whether the files being uploaded are the files you reviewed. If your publish workflow builds and uploads in one run, you approved a commit, and the package came from a build you never opened.

My position is that the approval should bind to bytes, not to a commit or a version string. I set this up for orion-browser-oss, a public Python package, and the workflows below come from that repository.

## Why should a PyPI release be split into two workflows?

As of 2026-11-27, my release setup has two workflows. The first builds the package and uploads it for review, with no publishing credential. The second publishes those exact files after a person approves. Because the second workflow never rebuilds, the files I reviewed are the files that PyPI is sent.

The first workflow is `prepare-release`. It runs when I dispatch it manually or push a `v*` tag, and it only has read access to the repository contents:

```yaml
# Builds a review candidate only. This workflow cannot request a PyPI credential.
permissions:
  contents: read
```

So pushing a tag doesn't publish anything. It runs the source checks and a secret scan, builds the wheel and source distribution, and stores them with a `SHA256SUMS` file in an Actions artifact named `reviewed-dist`. If the candidate is wrong, I throw it away and prepare another one.

The second workflow is `release`. I can only start it by hand, its verify job only runs from main, and it publishes an artifact that already exists.

## How do you make the build reproducible enough to review?

The release process I accepted on 2026-11-26 requires a clean rebuild to match the reviewed bytes. I get there with three controls: build tools pinned by hash, one recorded build epoch, and normalizers that remove differences between machines from both archives. If a later preparation produces different hashes, I stop instead of approving the new digest.

The build happens in a fresh virtual environment:

```bash
python -m venv "$RUNNER_TEMP/build"
"$RUNNER_TEMP/build/bin/python" -m pip install --require-hashes --force-reinstall -r bootstrap-requirements.txt
"$RUNNER_TEMP/build/bin/python" -m pip install --require-hashes --force-reinstall \
  -r .github/build-requirements.txt
export SOURCE_DATE_EPOCH=$(cat .github/source-date-epoch.txt)
"$RUNNER_TEMP/build/bin/python" -m build --no-isolation
python "$RUNNER_TEMP/normalize_sdist.py" dist/*.tar.gz "$SOURCE_DATE_EPOCH"
python "$RUNNER_TEMP/normalize_wheel.py" dist/*.whl
```

Two flags here are easy to drop by accident:

- **`--force-reinstall`**: pip skips the hash check for a package that is already installed at the pinned version. Forcing the reinstall means every tool comes from its hashed file.
- **`--no-isolation`**: an isolated build would fetch its own build dependencies. Turning isolation off keeps the build on the tools you just verified.

The normalizers handle what the pins can't. The source archive script sorts the members, clears the owner and group fields, and sets every timestamp to the epoch. The wheel script applies one fixed permission profile, so the builder's umask no longer changes the output. Both leave the file contents alone, and both refuse duplicate names and unsafe paths.

## What exactly should you review and approve?

Under the process accepted on 2026-11-26, I approve one SHA-256 digest: the hash of the `SHA256SUMS` file. That manifest lists the hash of the wheel and the hash of the source distribution, so a single value covers both packages. I also record the source commit, run ID, artifact ID and version alongside it.

The preparation workflow writes the manifest and prints its digest in the run summary:

```bash
cd dist
sha256sum *.whl *.tar.gz > SHA256SUMS
sha256sum SHA256SUMS | tee -a "$GITHUB_STEP_SUMMARY"
cat SHA256SUMS >> "$GITHUB_STEP_SUMMARY"
```

You need that outer digest because the manifest travels in the same artifact as the packages. If someone could swap a wheel, they could also rewrite the checksum beside it, and the two would still agree. The digest you recorded during review sits outside the artifact, so a rewritten manifest no longer matches.

Then I download the artifact and check it locally with the same script the release workflow uses:

```bash
python .github/verify_release.py reviewed MANIFEST_SHA256 VERSION
```

Passing that check proves identity, not quality. You still need to install the wheel and the source distribution into separate clean environments, run the tests that fit the change, and read through the metadata, licenses and archive contents.

## How does the release workflow refuse the wrong artifact?

The release workflow merged on 2026-11-27 takes four inputs: the build run ID, the artifact ID, the manifest digest and the version. It first confirms that the run was a successful preparation from the same repository. Then it checks the files themselves, and any mismatch stops the release before the publish job can start.

The run check matters because downloading an artifact by ID only proves that the artifact belongs to that run. It says nothing about which workflow produced it, or whether the source checks passed. So the verify job asks the GitHub API for the run's workflow path, status, conclusion and repository, and compares all of them with the expected values.

After that, `verify_release.py` checks the file set. This is the part that rejects extra and missing files:

```python
if {p.name for p in directory.iterdir()} != expected | {"SHA256SUMS"}:
    raise ValueError("unexpected release file inventory")
if any(p.is_symlink() or not p.is_file() for p in directory.iterdir()):
    raise ValueError("release entries must be regular files, never symlinks")
manifest = (directory / "SHA256SUMS").read_bytes()
if hashlib.sha256(manifest).hexdigest() != digest:
    raise ValueError("manifest checksum mismatch")
```

The script builds the expected filenames from the version you typed in, so a correct digest with the wrong version still fails. When everything passes, the job writes the run ID, artifact ID and digest to the run summary, and I can compare them with my review notes before I approve.

## How do you keep the publishing job small?

In the workflow merged on 2026-11-27, the publish job is the only one that can request a PyPI credential, so it does very little. It downloads the approved artifact, rechecks the hashes, copies two packages and uploads them. It has no checkout, no build and no dependency install, so repository code never runs beside that credential.

The job is tied to a GitHub environment named `pypi`, which is where the human approval happens:

```yaml
environment:
  name: pypi
  url: https://pypi.org/p/orion-browser-oss
```

It also repeats the hash check instead of trusting the earlier job, because it downloads the artifact again:

```bash
cd reviewed
test "$(sha256sum SHA256SUMS | cut -d ' ' -f1)" = "$EXPECTED_MANIFEST_SHA256"
sha256sum --check --strict SHA256SUMS
mkdir ../dist
cp -- *.whl *.tar.gz ../dist/
```

Only the wheel and source distribution reach the upload directory. The manifest stays behind, and the publishing action sends what is left.

## What do you have to configure outside the repository?

My runbook, verified on 2026-11-26, lists two settings that a workflow file cannot create: the Trusted Publisher on PyPI and the protection rules on the GitHub environment. If you skip the second one, the `pypi` environment is only a label, and the publish job can continue without anyone approving it.

Set these up before your first release:

1. On PyPI, add a Trusted Publisher with your project, owner, repository, the workflow file `release.yml` and the environment `pypi`. Use a pending publisher if the project has no uploads yet.
2. On GitHub, add required reviewers to the `pypi` environment.
3. Restrict that environment's allowed deployment branch to main.
4. Open both settings pages and confirm the live values, because the YAML can't tell you they're missing.

If required reviewers aren't available to you, leave the publisher disabled and upload the approved files manually. An environment that approves itself is not a substitute.

## What should you do when a release goes wrong?

The runbook verified on 2026-11-26 separates failures before upload from failures after it. Before upload, you cancel the run, discard the candidate and prepare a new one. After upload, you cannot overwrite the files on the package index, so you decide whether to yank the version and then prepare a corrected one.

Don't edit an approved artifact to save time. Once the files change, the approval no longer describes them.

You may also need to reproduce an older package after fixing the release tooling. For that, `prepare-release` accepts a full 40-character commit SHA that is already on main. It builds that source with that commit's own tool pins and epoch, and it records the source commit and the automation commit separately. Then you compare the new manifest with the original approval. If they differ, the old approval stands and the new files don't inherit it.

After a successful upload, download the packages from PyPI and compare their hashes with the approved set before you announce anything. That closes the loop: you reviewed specific bytes, you approved their digest, and you confirmed that the public files match.

If you only change one thing in your own pipeline, take the build step out of the job that publishes.
