# Deploy Debian - Sistema EST

This guide covers what can be prepared now and what to execute on the Debian server.

## 1. Files prepared in repository

- deploy/debian/setup-server.sh
- deploy/debian/deploy-app.sh
- deploy/debian/sistema-est.service
- deploy/debian/nginx-sistema-est.conf

## 2. Initial server preparation (root)

```bash
cd /opt
# copy project to /opt/sistema-est first (git clone or rsync)
bash /opt/sistema-est/deploy/debian/setup-server.sh
```

## 3. PostgreSQL quick setup (root)

```bash
sudo -u postgres psql <<'SQL'
CREATE DATABASE sistema_est;
CREATE USER sistema_est_user WITH ENCRYPTED PASSWORD 'change-this-password';
GRANT ALL PRIVILEGES ON DATABASE sistema_est TO sistema_est_user;
SQL
```

## 4. Configure environment

Create `/opt/sistema-est/.env` from `.env.example` and set at minimum:

- DATABASE_URL=postgresql://sistema_est_user:...@localhost:5432/sistema_est?schema=public
- AUTH_JWT_SECRET=long-random-secret-with-32-or-more-chars
- MOCK_AUTH_ENABLED=false
- BOOTSTRAP_ADMIN_USERNAME=admin
- BOOTSTRAP_ADMIN_PASSWORD=change-this-password

## 5. Systemd service setup (root)

```bash
cp /opt/sistema-est/deploy/debian/sistema-est.service /etc/systemd/system/sistema-est.service
systemctl daemon-reload
systemctl enable sistema-est
```

## 6. Build and run app (as app user)

```bash
cd /opt/sistema-est
bash deploy/debian/deploy-app.sh
```

## 7. Nginx setup (root)

```bash
cp /opt/sistema-est/deploy/debian/nginx-sistema-est.conf /etc/nginx/sites-available/sistema-est
ln -sf /etc/nginx/sites-available/sistema-est /etc/nginx/sites-enabled/sistema-est
nginx -t
systemctl restart nginx
```

Edit `server_name` in nginx config before restarting nginx.

## 8. HTTPS with Certbot (optional but recommended)

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d example.com
```

## 9. Verify service

```bash
systemctl status sistema-est --no-pager
journalctl -u sistema-est -n 100 --no-pager
```

## 10. Notes

- Next.js 16 requires Node >= 20.9.
- Keep `MOCK_AUTH_ENABLED=false` in production.
- Run backups for PostgreSQL regularly.
