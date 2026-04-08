#!/usr/bin/env bash
set -euo pipefail

# Run as application user inside project directory.
# Example: cd /opt/sistema-est && bash deploy/debian/deploy-app.sh

if [ ! -f package.json ]; then
  echo "package.json not found in current directory"
  exit 1
fi

if [ ! -f .env ]; then
  echo ".env not found. Create it before deployment."
  exit 1
fi

export NODE_ENV=production

npm ci
npm run prisma:generate
npm run prisma:deploy
npm run db:seed
npm run build

sudo systemctl restart sistema-est
sudo systemctl status sistema-est --no-pager

echo "Application deploy completed."