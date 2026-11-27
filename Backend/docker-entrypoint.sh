#!/bin/sh
set -e

echo "Applying database schema migrations with Drizzle..."
npx drizzle-kit push || echo "Warning: drizzle-kit push exited with status $?"

echo "Starting backend service..."
exec "$@"
