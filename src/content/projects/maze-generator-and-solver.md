---
title: 'Maze Generator and Solver'
summary: 'A recursive backtracking algorithm to create a maze and a solver to complete the maze.'
tech:
  - 'Unity'
  - 'C#'
date: 2026-07-11
featured: true
# image: ../../assets/projects/maze-generator-and-solver.png
# imageAlt: 'Describe the screenshot'
---

## What I built

- Creates a grid of cells based on the user's input size, then searches through the grid until every cell has been updated and assigned directions
- Has 2 modes, one with an exit to the maze and another with treasure within the maze, generating a goal once the maze is built
- The solver uses a backtracking algorithm to search for the endpoint, updating each cell's display as it passes so its path is shown
- Uses Coroutines to slow down generation and solving so they are visible instead of instantaneous

## What I learned

**TODO:** What did you learn building it?
