#!/bin/sh
# Makes every figure of the book again from its source, into figures/. Node 22 or later, and nothing to install.
set -e
cd "$(dirname "$0")/.."
node workshop/book/figures/build.mjs
