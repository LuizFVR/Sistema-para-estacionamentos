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

# Protege o arquivo de variaveis de ambiente
chmod 600 .env

export NODE_ENV=production

# pnpm e o gerenciador de pacotes do projeto
if ! command -v pnpm >/dev/null 2>&1; then
  npm install -g pnpm
fi

pnpm install --frozen-lockfile
pnpm prisma generate
pnpm prisma migrate deploy
pnpm build

sudo systemctl restart sistema-est
sudo systemctl status sistema-est --no-pager

echo "Application deploy completed."