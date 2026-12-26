#!/usr/bin/env bash
# Publica en Nginx, con su certificado de Let's Encrypt, los dominios propios que las empresas verificaron
# en Plataforma › Dominio de acceso (PLT-13) y el subdominio de cada empresa nueva (carronero.gestioncarnica.com),
# y retira los que ya no están activos. Un subdominio nuevo se activa en el sistema solo cuando ya abre con su certificado.
# Corre como root desde cron cada minuto (así la empresa nueva tiene su dirección casi al entrar):
#   * * * * * bash /var/www/aycha/infrastructure/deploy/dominios.sh >> /var/log/aycha-dominios.log 2>&1
# Solo crea archivos en /etc/nginx/aycha-dominios/: no toca los otros sitios del servidor.
# Lo que cambia por servidor va antes del comando: PHP_BIN, FPM_SOCK, WEBROOT y PUERTO_WEB. En gestioncarnica.com:
#   /etc/cron.d/aycha-dominios (con SHELL y PATH, como aycha-tareas):
#   * * * * * root PHP_BIN=/usr/bin/php8.4 FPM_SOCK=/run/php/aycha.sock WEBROOT=/var/www/certbot-aycha bash /var/www/aycha/infrastructure/deploy/dominios.sh >> /var/log/aycha-dominios.log 2>&1
# Let's Encrypt da hasta 50 certificados nuevos por semana para gestioncarnica.com: si se pasa, el resto espera y entra por la general.
# Una sola vez, al instalarlo: echo 'include /etc/nginx/aycha-dominios/*.conf;' > /etc/nginx/conf.d/aycha-dominios.conf
# y en Aycha (.env de la API y de la web): PLATAFORMA_HOSTS=gestioncarnica.intelectalab.com
set -euo pipefail

APP=/var/www/aycha
DIR=/etc/nginx/aycha-dominios
WEBROOT=${WEBROOT:-/var/www/letsencrypt-aycha}
PHP_BIN=${PHP_BIN:-php}
FPM_SOCK=${FPM_SOCK:-/run/php/php8.4-fpm.sock}
PUERTO_WEB=${PUERTO_WEB:-3020}

# Una vuelta a la vez: sacar varios certificados puede tardar más de un minuto.
exec 9> /run/lock/aycha-dominios.lock
flock -n 9 || exit 0
IP=$(curl -fsS -4 https://api.ipify.org || hostname -I | awk '{print $1}')
mkdir -p "$DIR" "$WEBROOT"

recargar() { nginx -t -q && systemctl reload nginx; }

# Si la configuración de Nginx ya viene mal (de este u otro sitio), no se toca nada.
nginx -t -q || { echo "$(date -Is) la configuración de nginx ya tiene un error: no se hace nada"; exit 1; }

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
        fastcgi_pass unix:$FPM_SOCK;
    }
    location / {
        proxy_pass http://127.0.0.1:$PUERTO_WEB;
        proxy_set_header Host \$host;
        proxy_set_header X-Tenant-Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
CONF
}

artisan() { (cd "$APP/apps/api" && sudo -u www-data "$PHP_BIN" artisan "$@"); }
ACTIVOS=$(artisan plt:dominios-activos)
PENDIENTES=$(artisan plt:dominios-activos --pendientes)

for h in $ACTIVOS; do
  [[ "$h" =~ ^[a-z0-9.-]+$ ]] || continue
  if [ -f "$DIR/$h.conf" ] && grep -q "listen 443" "$DIR/$h.conf"; then continue; fi
  # Si falló hace menos de una hora se espera: Let's Encrypt bloquea los intentos seguidos.
  [ -n "$(find "$DIR/$h.fallo" -mmin -60 2>/dev/null)" ] && continue
  # El dominio debe apuntar ya a este servidor (el CNAME); si no, se intenta en la próxima vuelta.
  if ! getent ahostsv4 "$h" | awk '{print $1}' | grep -qx "$IP"; then
    echo "$(date -Is) $h todavía no apunta a $IP"; continue
  fi
  http_solo "$h"
  recargar || { rm -f "$DIR/$h.conf"; echo "$(date -Is) $h: nginx rechazó la configuración"; continue; }
  if certbot certonly --webroot -w "$WEBROOT" -d "$h" --non-interactive --agree-tos --keep-until-expiring -q; then
    completo "$h"
    if recargar; then rm -f "$DIR/$h.fallo"; echo "$(date -Is) $h publicado"; else touch "$DIR/$h.fallo"; rm -f "$DIR/$h.conf"; recargar; echo "$(date -Is) $h: nginx rechazó la configuración"; fi
  else
    touch "$DIR/$h.fallo"; rm -f "$DIR/$h.conf"; recargar; echo "$(date -Is) $h: no se pudo sacar el certificado"
  fi
done

# Subdominios de empresas nuevas: se activan (el ingreso empieza a llevar ahí) solo si ya abren con su certificado.
for h in $PENDIENTES; do
  [ -f "$DIR/$h.conf" ] && grep -q "listen 443" "$DIR/$h.conf" || continue
  if curl -fsS -o /dev/null --max-time 20 "https://$h/login"; then echo "$(date -Is) $(artisan plt:dominio-publicado "$h")"
  else echo "$(date -Is) $h todavía no abre"; fi
done

# Un certificado renovado no se usa hasta recargar Nginx (certbot los renueva por carpeta, sin avisarle).
if [ -n "$(find -L /etc/letsencrypt/live -path '*gestioncarnica*' -name fullchain.pem -newer "$DIR/.recargado" 2>/dev/null)" ] || [ ! -f "$DIR/.recargado" ]; then
  recargar && touch "$DIR/.recargado"
fi

# Sin ninguno activo no se retira nada: es más probable un error de lectura que quedarse sin dominios.
[ -n "$ACTIVOS" ] || exit 0

# Los que ya no están activos se retiran (el certificado queda; certbot deja de renovarlo al no usarse).
for f in "$DIR"/*.conf; do
  [ -e "$f" ] || continue
  h=$(basename "$f" .conf)
  if ! grep -qx "$h" <<<"$ACTIVOS"; then rm -f "$f"; recargar; echo "$(date -Is) $h retirado"; fi
done
