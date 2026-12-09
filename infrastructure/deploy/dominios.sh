#!/usr/bin/env bash
# Publica en Nginx, con su certificado de Let's Encrypt, los dominios propios que las empresas verificaron
# en Plataforma › Dominio de acceso (PLT-13), y retira los que ya no están activos.
# Corre como root desde cron cada 5 minutos:
#   */5 * * * * bash /var/www/aycha/infrastructure/deploy/dominios.sh >> /var/log/aycha-dominios.log 2>&1
# Solo crea archivos en /etc/nginx/aycha-dominios/: no toca los otros sitios del servidor.
# Una sola vez, al instalarlo: echo 'include /etc/nginx/aycha-dominios/*.conf;' > /etc/nginx/conf.d/aycha-dominios.conf
# y en Aycha (.env de la API y de la web): PLATAFORMA_HOSTS=gestioncarnica.intelectalab.com
set -euo pipefail

APP=/var/www/aycha
DIR=/etc/nginx/aycha-dominios
WEBROOT=/var/www/letsencrypt-aycha
IP=$(curl -fsS -4 https://api.ipify.org || hostname -I | awk '{print $1}')
mkdir -p "$DIR" "$WEBROOT"

recargar() { nginx -t -q && systemctl reload nginx; }

# Bloque solo en el puerto 80: para que Let's Encrypt compruebe el dominio antes de tener certificado.
http_solo() {
  cat > "$DIR/$1.conf" <<CONF
server {
    listen 80;
    server_name $1;
    location /.well-known/acme-challenge/ { root $WEBROOT; }
    location / { return 404; }
}
CONF
}

# Bloque completo: igual que el sitio general, con el certificado del dominio.
completo() {
  cat > "$DIR/$1.conf" <<CONF
server {
    listen 80;
    server_name $1;
    location /.well-known/acme-challenge/ { root $WEBROOT; }
    location / { return 301 https://\$host\$request_uri; }
}
server {
    listen 443 ssl;
    server_name $1;
    client_max_body_size 25m;
    ssl_certificate /etc/letsencrypt/live/$1/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$1/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    location /api/ {
        root $APP/apps/api/public;
        try_files \$uri /index.php?\$query_string;
    }
    location = /index.php {
        root $APP/apps/api/public;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME \$document_root/index.php;
        fastcgi_param HTTP_X_TENANT_HOST \$host;
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
    }
    location / {
        proxy_pass http://127.0.0.1:3020;
        proxy_set_header Host \$host;
        proxy_set_header X-Tenant-Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
CONF
}

ACTIVOS=$(cd "$APP/apps/api" && sudo -u www-data php artisan plt:dominios-activos)

for h in $ACTIVOS; do
  [[ "$h" =~ ^[a-z0-9.-]+$ ]] || continue
  if [ -f "$DIR/$h.conf" ] && grep -q "listen 443" "$DIR/$h.conf"; then continue; fi
  # El dominio debe apuntar ya a este servidor (el CNAME); si no, se intenta en la próxima vuelta.
  if ! getent ahostsv4 "$h" | awk '{print $1}' | grep -qx "$IP"; then
    echo "$(date -Is) $h todavía no apunta a $IP"; continue
  fi
  http_solo "$h"; recargar
  if certbot certonly --webroot -w "$WEBROOT" -d "$h" --non-interactive --agree-tos --keep-until-expiring -q; then
    completo "$h"
    if recargar; then echo "$(date -Is) $h publicado"; else rm -f "$DIR/$h.conf"; recargar; echo "$(date -Is) $h: nginx rechazó la configuración"; fi
  else
    rm -f "$DIR/$h.conf"; recargar; echo "$(date -Is) $h: no se pudo sacar el certificado"
  fi
done

# Los que ya no están activos se retiran (el certificado queda; certbot deja de renovarlo al no usarse).
for f in "$DIR"/*.conf; do
  [ -e "$f" ] || continue
  h=$(basename "$f" .conf)
  if ! grep -qx "$h" <<<"$ACTIVOS"; then rm -f "$f"; recargar; echo "$(date -Is) $h retirado"; fi
done
