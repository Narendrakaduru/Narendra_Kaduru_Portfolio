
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

# Check for changes
if [ -z "$(git status --porcelain)" ]; then
    echo "No changes detected. Nothing to commit."
    exit 0
fi

# Ask for commit message
read -rp "Enter commit message: " COMMIT_MSG

if [ -z "$COMMIT_MSG" ]; then
    echo "Error: Commit message cannot be empty."
    exit 1
fi

# Stage and commit
git add .
git commit -m "$COMMIT_MSG"

# Push current branch
echo ""
echo "Pushing branch: $BRANCH"
git push origin "$BRANCH"

# Ask for release tag
read -rp "Enter release tag (e.g., v1.0.2): " TAG

if [ -z "$TAG" ]; then
    echo "No tag entered. Commit and branch push completed."
    exit 0
fi

# Check if tag already exists
if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null; then
    echo "Error: Tag $TAG already exists locally."
    exit 1
fi

# Create tag on latest commit
git tag "$TAG" HEAD

# Push tag
git push origin "$TAG"

echo ""
echo "=================================="
echo "       Release Completed!"
echo "=================================="
echo "Branch : $BRANCH"
echo "Commit : $(git rev-parse --short HEAD)"
echo "Tag    : $TAG"
echo "=================================="