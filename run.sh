#!/bin/sh
# Production entry point for the Oracle Cloud deployment, run under PM2.
#
# The app reads its settings from the environment (SECRET_KEY, PORT), and
# PM2 does not read .env files, so load it here. See .env.example for the
# variables that matter.
# Run with: pm2 start run.sh --name accessible-coding
set -a
. "$(dirname "$0")/.env"
set +a

cd "$(dirname "$0")"
# One worker process, with threads. The Python shell keeps its sessions in
# a dict inside this process, so a second worker has its own empty dict and
# every other request misses: the first command after opening the shell came
# back with "The Python shell is not open", the second worked. Threads keep
# the site answering while a command runs instead of a second registry.
exec ./venv/bin/gunicorn \
  --bind "0.0.0.0:${PORT:-3000}" \
  --workers 1 \
  --worker-class gthread \
  --threads 4 \
  --timeout 120 \
  --access-logfile - \
  wsgi:app
