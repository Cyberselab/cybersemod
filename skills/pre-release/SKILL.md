---
name: pre-release
description: Prepare a repository or package release by updating version metadata and release notes, validating the diff, and checking the intended Git tag. Use when asked to prepare, bump, finalize, or tag a version.
---

# Prepare a release

1. **Identify the target.** Read applicable repository instructions and release documentation. Inspect the worktree, reachable release history, existing tags, and release tooling. Determine the package scope, version scheme, and tag format. If the requested version or scope is ambiguous, ask before editing. If the intended tag already exists, report its commit and stop. Preserve unrelated changes.
2. **Update version metadata.** Follow the repository's release tooling and source of truth. For a workspace, discover members from its configuration and check whether packages share a version or release independently. Update only the intended manifests and required internal dependency ranges. If needed, regenerate lockfile metadata with the project's package manager and check for unrelated dependency changes. If automation derives versions from tags, preserve that workflow.
3. **Prepare release notes.** Follow the existing changelog location, language, date convention, and format, including any changeset or generation workflow. Base the entry on changes since the previous release of the same package or release line and the intended release diff. For a first release, use the relevant history. Preserve prior entries and avoid duplicate headings. If no changelog is maintained, include draft notes in the report.
4. **Validate the release.** Review staged, unstaged, and new files. Run `git diff --check` and `git diff --cached --check` plus the applicable repository checks, such as frozen installation, type checking, tests, and build. Verify versions, internal references, and release notes against the target. Report failed or skipped checks before proceeding.
5. **Commit or tag only when requested.** Include only release changes in a requested commit. Before tagging, confirm validation passed, the worktree is clean, and the intended commit contains the required release metadata. Check the tag name again. Follow the project's tagging convention. For an annotated tag, use `git tag -a "<tag>" "<commit>" -m "<tag>"` with the resolved values. Verify that `git rev-parse "<tag>^{commit}"` matches the intended commit. Never move an existing tag.

Report the release scope, changed files, validation results, and any commit or tag created. Pushes, publication, hosted releases, production migrations, and deployments require separate authorization.
