#!/usr/bin/env bash
set -euo pipefail

# Backup automatico do PostgreSQL para o banco do Sistema EST.
# Configure no cron (como root ou usuario postgres):
#   0 2 * * * /opt/sistema-est/deploy/debian/backup-db.sh >> /var/log/sistema-est-backup.log 2>&1

BACKUP_DIR="/var/backups/sistema-est"
DB_NAME="sistema_est"
RETENTION_DAYS=14
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"
chmod 750 "$BACKUP_DIR"

pg_dump -U postgres "$DB_NAME" | gzip > "$BACKUP_FILE"
chmod 640 "$BACKUP_FILE"

# Remove backups mais antigos que RETENTION_DAYS dias
find "$BACKUP_DIR" -name "${DB_NAME}_*.sql.gz" -mtime +"$RETENTION_DAYS" -delete

echo "$(date '+%Y-%m-%d %H:%M:%S') Backup concluido: $BACKUP_FILE"
