---
name: user-handles-commit
description: User reviews and commits all changes themselves
metadata:
  type: feedback
---

Never run `git commit` (or `git push`) in this project. The user reviews all changes and commits/pushes them themselves. This rule was honored by running `git reset --mixed HEAD~1` after the first unauthorized commit, leaving all changes uncommitted in the working tree.
