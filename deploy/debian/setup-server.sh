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

# pnpm
if ! command -v pnpm >/dev/null 2>&1; then
  npm install -g pnpm
fi

# Create application user and folder
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd --system --create-home --shell /bin/bash "$APP_USER"
fi

mkdir -p "$APP_DIR"
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"

# Garante permissao restrita no .env assim que ele for criado
if [ -f "$APP_DIR/.env" ]; then
  chmod 600 "$APP_DIR/.env"
  chown "$APP_USER":"$APP_USER" "$APP_DIR/.env"
fi

# Basic firewall policy: apenas SSH e HTTP (porta 80)
# Para HTTPS adicione: ufw allow 443/tcp
ufw allow OpenSSH
ufw allow 80/tcp
ufw --force enable

# Instala configuracao do systemd e nginx
cp "$(dirname "$0")/sistema-est.service" /etc/systemd/system/sistema-est.service
systemctl daemon-reload
systemctl enable sistema-est

cp "$(dirname "$0")/nginx-sistema-est.conf" /etc/nginx/sites-available/sistema-est
ln -sf /etc/nginx/sites-available/sistema-est /etc/nginx/sites-enabled/sistema-est
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "Server base setup complete."
echo ""
echo "Proximos passos:"
echo "  1. Copie o projeto para $APP_DIR"
echo "  2. Crie o arquivo $APP_DIR/.env (use .env.example como base)"
echo "  3. Configure o PostgreSQL e crie o banco de dados"
echo "  4. Edite nginx-sistema-est.conf e substitua SEU_IP_OU_HOSTNAME pelo IP do servidor"
echo "  5. Execute: cd $APP_DIR && bash deploy/debian/deploy-app.sh"