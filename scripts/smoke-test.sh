#!/usr/bin/env bash
# Tests de fumée bout en bout de MedIA Care déployé.
#   bash scripts/smoke-test.sh <BACKEND_URL> <FRONTEND_URL>
# Variables facultatives : SMOKE_EMAIL / SMOKE_PASSWORD (compte établissement) pour tester
# la pré-analyse IA authentifiée de bout en bout.
set -uo pipefail

BACKEND="${1:?URL du backend requise}"; BACKEND="${BACKEND%/}"
FRONTEND="${2:?URL du frontend requise}"; FRONTEND="${FRONTEND%/}"
FAILED=0

pass() { echo "  ✔ $1"; }
fail() { echo "  ✘ $1"; FAILED=1; }

# Les services gratuits (Render) se mettent en veille : on laisse le temps du réveil.
wait_for() {
  local url="$1"
  for _ in $(seq 1 12); do
    curl -fs -m 60 -o /dev/null "$url" && return 0
    sleep 10
  done
  return 1
}

echo "Backend : $BACKEND"
wait_for "$BACKEND/health" && pass "santé du backend (/health)" || fail "le backend ne répond pas"

db_check=$(curl -s -m 60 -o /dev/null -w "%{http_code}" -H "Content-Type: application/json" \
  -d '{"email":"smoke-test@invalid.example","password":"wrong-password"}' "$BACKEND/api/v1/auth/session")
[[ "$db_check" == "401" || "$db_check" == "400" ]] && pass "connexion à la base (login refusé proprement : $db_check)" \
  || fail "authentification / base de données (HTTP $db_check)"

ai_status=""
for _ in $(seq 1 6); do
  ai_status=$(curl -s -m 90 "$BACKEND/api/v1/ai/health")
  echo "$ai_status" | grep -q '"status":"ok"' && break
  sleep 15
done
echo "$ai_status" | grep -q '"provider":"medai"' && echo "$ai_status" | grep -q '"status":"ok"' \
  && pass "modèle IA joignable depuis le backend ($ai_status)" || fail "modèle IA : $ai_status"

echo "Frontend : $FRONTEND"
home=$(curl -s -m 60 "$FRONTEND/")
echo "$home" | grep -q '<div id="root"' && pass "page d'accueil servie" || fail "page d'accueil"
deep=$(curl -s -m 60 -o /dev/null -w "%{http_code}" "$FRONTEND/etablissement/login")
[[ "$deep" == "200" ]] && pass "routes de l'application (SPA) : $deep" || fail "route /etablissement/login : $deep"

cors=$(curl -s -m 60 -D - -o /dev/null -X OPTIONS "$BACKEND/api/v1/auth/session" \
  -H "Origin: $FRONTEND" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: content-type,authorization")
echo "$cors" | grep -qi "access-control-allow-origin: \(\*\|$FRONTEND\)" && pass "CORS autorise $FRONTEND" || fail "CORS refuse $FRONTEND"

if [[ -n "${SMOKE_EMAIL:-}" && -n "${SMOKE_PASSWORD:-}" ]]; then
  login=$(curl -s -m 60 -H "Content-Type: application/json" \
    -d "{\"email\":\"$SMOKE_EMAIL\",\"password\":\"$SMOKE_PASSWORD\"}" "$BACKEND/api/v1/auth/session")
  token=$(echo "$login" | sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p')
  if [[ -n "$token" ]]; then
    pass "connexion du compte de test"
    prediction=$(curl -s -m 90 -H "Authorization: Bearer $token" -H "Content-Type: application/json" \
      -d '{"symptoms":"Fi\u00e8vre 39,5\u00b0, frissons, sueurs, c\u00e9phal\u00e9es depuis 3 jours","age":30,"gender":"M","exams":"TDR paludisme positif"}' \
      "$BACKEND/api/v1/ai/predict")
    echo "$prediction" | grep -q '"simulated":false' && echo "$prediction" | grep -q 'Paludisme' \
      && pass "pré-analyse par le modèle IA réel (Paludisme en tête)" || fail "pré-analyse IA : ${prediction:0:300}"
  else
    fail "connexion du compte de test : ${login:0:200}"
  fi
else
  echo "  (SMOKE_EMAIL / SMOKE_PASSWORD absents : test de pré-analyse authentifiée ignoré)"
fi

exit $FAILED
