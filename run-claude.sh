#!/bin/bash
set -e
TASK=$(cat /Users/jp/Documents/Projects/parkfinder/TASK.md)
claude --dangerously-skip-permissions --model claude-fable-5 "$TASK"
