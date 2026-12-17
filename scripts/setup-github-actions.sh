#!/usr/bin/env bash
# ตั้ง GitHub Actions variables และ secrets ที่ .github/workflows/ci-cd.yml ใช้
#
#   scripts/setup-github-actions.sh             ตั้งค่าจริง
#   scripts/setup-github-actions.sh --dry-run   ดูว่าจะตั้งอะไร ไม่เรียก gh
#
# - variable: ใช้ค่าจาก environment ชื่อเดียวกัน ถ้าไม่ตั้งใช้ค่าเริ่มต้นด้านล่าง
# - secret:   ใช้ค่าจาก environment ชื่อเดียวกัน ถ้าไม่ตั้งจะถาม (พิมพ์แล้วไม่แสดง)
#             กด Enter ว่าง = ข้าม ค่าที่มีอยู่บน GitHub ไม่ถูกแก้
# - เปลี่ยน repo ปลายทางด้วย REPO=owner/name
#
# ห้ามใส่ค่า secret ลงในไฟล์นี้
set -euo pipefail

REPO="${REPO:-efangly/smtrack-v2}"
DRY_RUN=0
case "${1:-}" in
  '') ;;
  --dry-run) DRY_RUN=1 ;;
  *) echo "usage: $0 [--dry-run]" >&2; exit 2 ;;
esac

# NEXT_PUBLIC_* ถูกฝังในไฟล์ JavaScript ตอน build ทุกคนอ่านได้ ห้ามใส่ค่าลับ
# ค่าที่ตั้งบน GitHub ทับค่าเริ่มต้นใน workflow
VARIABLES=(
  "GITOPS_REPOSITORY=efangly/thanes-configs"
  "DOCKERHUB_NAMESPACE=siamatic"
  "NEXT_PUBLIC_API_BASE_URL=https://api.siamatic.work/log"
  "NEXT_PUBLIC_AUTH_API_BASE_URL=https://api.siamatic.work/auth"
  "NEXT_PUBLIC_AUTH_SYNC_ACTIVE=true"
  "NEXT_PUBLIC_DEVICE_IMAGE_BASE_URL=https://files.siamatic.work/media"
  "NEXT_PUBLIC_ENABLED_PRODUCTS=smtrack,legacy,tlog"
  "NEXT_PUBLIC_LEGACY_API_BASE_URL=https://api.siamatic.work/legacy"
  "NEXT_PUBLIC_LEGACY_WRITES_ENABLED=false"
  "NEXT_PUBLIC_SITE_URL=https://siamatic.work"
)

SECRETS=(
  "DOCKER_USERNAME|บัญชี Docker Hub ที่ push image ได้"
  "DOCKER_PASSWORD|รหัสหรือ access token ของ Docker Hub"
  "GITOPS_PAT|fine-grained PAT ของ repo gitops (Contents: read and write)"
  "TELEGRAM_BOT_TOKEN|token ของ Telegram bot (ไม่บังคับ)"
  "TELEGRAM_CHAT_ID|chat id ที่จะแจ้งผล (ไม่บังคับ)"
)

if [[ $DRY_RUN -eq 0 ]]; then
  command -v gh >/dev/null || { echo "ไม่พบ gh — ติดตั้งด้วย: brew install gh" >&2; exit 1; }
  gh auth status >/dev/null 2>&1 || { echo "ยังไม่ได้ login — รัน: gh auth login" >&2; exit 1; }
  gh repo view "$REPO" >/dev/null || { echo "เข้าถึง $REPO ไม่ได้" >&2; exit 1; }
fi

echo "repo: $REPO"
echo "== variables"
for entry in "${VARIABLES[@]}"; do
  name="${entry%%=*}"
  default="${entry#*=}"
  value="${!name:-$default}"
  echo "  $name=$value"
  [[ $DRY_RUN -eq 1 ]] || gh variable set "$name" --repo "$REPO" --body "$value"
done

echo "== secrets"
skipped=()
for entry in "${SECRETS[@]}"; do
  name="${entry%%|*}"
  hint="${entry#*|}"
  value="${!name:-}"
  if [[ $DRY_RUN -eq 1 ]]; then
    if [[ -n $value ]]; then echo "  $name (จาก environment)"; else echo "  $name (จะถาม)"; fi
    continue
  fi
  if [[ -z $value && -t 0 ]]; then
    read -r -s -p "  $name — $hint: " value
    echo
  fi
  if [[ -z $value ]]; then
    skipped+=("$name")
    continue
  fi
  # ส่งทาง stdin ค่าจึงไม่โผล่ในรายการ process
  printf '%s' "$value" | gh secret set "$name" --repo "$REPO"
done

if [[ $DRY_RUN -eq 1 ]]; then
  echo "dry run — ยังไม่ได้ตั้งค่าอะไร"
  exit 0
fi

if [[ ${#skipped[@]} -gt 0 ]]; then
  echo "ข้าม: ${skipped[*]}"
fi
echo "== บน GitHub ตอนนี้"
gh variable list --repo "$REPO"
gh secret list --repo "$REPO"
