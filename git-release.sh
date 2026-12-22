#!/bin/bash

set -e

echo "=================================="
echo "       Git Commit & Release"
echo "=================================="

# Get current branch
BRANCH=$(git branch --show-current)

if [ -z "$BRANCH" ]; then
    echo "Error: Could not detect current Git branch."
    exit 1
fi

echo "Current branch: $BRANCH"

# Feature branch mode: commit & push to feature branch, do not tag
if [ "$BRANCH" != "main" ]; then
    if [ -n "$(git status --porcelain)" ]; then
        read -rp "Enter commit message: " COMMIT_MSG

        if [ -z "$COMMIT_MSG" ]; then
            echo "Error: Commit message cannot be empty."
            exit 1
        fi

        # Stage tracked changes only: a stray untracked file must not end up in
        # the commit. Add new files explicitly with `git add <path>` first.
        git add -u
        git commit -m "$COMMIT_MSG"

        echo ""
        echo "Pushing branch: $BRANCH"
        git push origin "$BRANCH"
    else
        echo "Working tree clean."
    fi

    echo ""
    echo "Releases can only be created from 'main'."
    echo "Next: merge '$BRANCH' into 'main' via Pull Request, then switch to 'main' and run this script to tag."
    exit 0
fi

# Main branch mode (branch-protection safe: never pushes directly to main)
if [ -n "$(git status --porcelain)" ]; then
    echo "Error: Working tree has uncommitted changes on 'main'."
    echo "Commit and merge changes via a feature branch PR first."
    exit 1
fi

echo "Syncing local 'main' with origin/main..."
git fetch origin main
git pull --ff-only origin main

LOCAL_SHA=$(git rev-parse HEAD)
REMOTE_SHA=$(git rev-parse origin/main)
if [ "$LOCAL_SHA" != "$REMOTE_SHA" ]; then
    echo "Error: Local 'main' ($LOCAL_SHA) does not match origin/main ($REMOTE_SHA)."
    echo "Ensure all commits on 'main' are merged via PR before releasing."
    exit 1
fi

# Ask for release tag
read -rp "Enter release tag (e.g., v1.0.2): " TAG

if [ -z "$TAG" ]; then
    echo "No tag entered. Exiting without creating a release."
    exit 0
fi

if ! echo "$TAG" | grep -Eq '^v[0-9]+\.[0-9]+\.[0-9]+$'; then
    echo "Error: Tag '$TAG' must match semantic version format vX.Y.Z (e.g., v1.0.2)."
    exit 1
fi

# Check if tag already exists locally or on origin
if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null; then
    echo "Error: Tag $TAG already exists locally."
    exit 1
fi

if git ls-remote --exit-code --tags origin "refs/tags/$TAG" >/dev/null 2>&1; then
    echo "Error: Tag $TAG already exists on origin."
    exit 1
fi

# Create tag on synced origin/main commit and push ONLY the tag
git tag "$TAG" HEAD
git push origin "$TAG"

echo ""
echo "=================================="
echo "       Release Completed!"
echo "=================================="
echo "Branch : $BRANCH"
echo "Commit : $(git rev-parse --short HEAD)"
echo "Tag    : $TAG"
echo "=================================="
