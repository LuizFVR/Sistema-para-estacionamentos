#!/usr/bin/env bash
set -euo pipefail

# Run as root on Debian 12+.
# This script installs base dependencies for hosting Sistema EST.

APP_USER="sistemaest"
APP_DIR="/opt/sistema-est"

apt update
apt install -y curl git ca-certificates gnupg ufw nginx postgresql postgresql-contrib

# Node.js 20 LTS
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt install -y nodejs
fi

# Create application user and folder
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --create-home --shell /bin/bash "$APP_USER"
fi

mkdir -p "$APP_DIR"
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

# Basic firewall policy
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

echo "Server base setup complete."
echo "Next: copy project to $APP_DIR and configure .env + PostgreSQL."