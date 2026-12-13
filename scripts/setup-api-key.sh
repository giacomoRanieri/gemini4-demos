#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID=""
PROJECT_NAME=""
BILLING_ACCOUNT=""
GCLOUD_CONFIG=""
KEY_DISPLAY_NAME="gemini4-demos-key"
ENV_FILE=".env.local"
CREATE_PROJECT=0

usage() {
  cat <<EOF
Usage: $(basename "$0") [options]

Provision a Gemini-only restricted API key using the gcloud CLI and store it
in a gitignored env file (default: .env.local). Never prints the key to stdout.

Options:
  --project <ID>             Google Cloud project ID (defaults to active gcloud project)
  --create-project           Create the GCP project if it does not exist yet
  --project-name <NAME>      Display name when creating a project (defaults to project ID)
  --billing-account <ID>     Link a Cloud Billing account to the project
  --config <NAME>            Named gcloud configuration to use (CLOUDSDK_ACTIVE_CONFIG_NAME)
  --name <DISPLAY_NAME>      API key display name (default: ${KEY_DISPLAY_NAME})
  --env-file <PATH>          Target env file (default: ${ENV_FILE})
  --help                     Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project)
      PROJECT_ID="${2:-}"
      shift 2
      ;;
    --create-project)
      CREATE_PROJECT=1
      shift
      ;;
    --project-name)
      PROJECT_NAME="${2:-}"
      shift 2
      ;;
    --billing-account)
      BILLING_ACCOUNT="${2:-}"
      shift 2
      ;;
    --config)
      GCLOUD_CONFIG="${2:-}"
      shift 2
      ;;
    --name)
      KEY_DISPLAY_NAME="${2:-}"
      shift 2
      ;;
    --env-file)
      ENV_FILE="${2:-}"
      shift 2
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if ! command -v gcloud >/dev/null 2>&1; then
  echo "Error: gcloud CLI not found. Install Google Cloud SDK first." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Error: node is required to parse gcloud JSON responses safely." >&2
  exit 1
fi

export CLOUDSDK_CORE_DISABLE_PROMPTS=1
if [[ -n "$GCLOUD_CONFIG" ]]; then
  export CLOUDSDK_ACTIVE_CONFIG_NAME="$GCLOUD_CONFIG"
fi

if ! gcloud auth print-access-token >/dev/null 2>&1; then
  echo "Error: gcloud is not authenticated non-interactively." >&2
  echo "Run: gcloud auth login" >&2
  echo "Or pass --config <CONFIG_NAME> if you have another authenticated gcloud configuration." >&2
  exit 1
fi

if [[ -z "$PROJECT_ID" ]]; then
  PROJECT_ID="$(gcloud config get-value project 2>/dev/null || true)"
  if [[ "$PROJECT_ID" == "(unset)" ]]; then
    PROJECT_ID=""
  fi
fi

if [[ -z "$PROJECT_ID" ]]; then
  echo "Error: No GCP project selected." >&2
  echo "Pass --project <PROJECT_ID> or inspect available projects with: gcloud projects list" >&2
  exit 1
fi

if ! gcloud projects describe "$PROJECT_ID" >/dev/null 2>&1; then
  if [[ "$CREATE_PROJECT" -eq 1 ]]; then
    TARGET_NAME="${PROJECT_NAME:-$PROJECT_ID}"
    echo "Creating GCP project '$PROJECT_ID' ($TARGET_NAME)..."
    gcloud projects create "$PROJECT_ID" --name="$TARGET_NAME" --quiet
  else
    echo "Error: Project '$PROJECT_ID' does not exist or is inaccessible." >&2
    echo "Pass --create-project to create it, or pick an existing project with --project." >&2
    exit 1
  fi
fi

if [[ -n "$BILLING_ACCOUNT" ]]; then
  echo "Linking billing account to project '$PROJECT_ID'..."
  gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT" --quiet >/dev/null
fi

echo "Enabling required APIs (apikeys.googleapis.com, generativelanguage.googleapis.com)..."
gcloud services enable apikeys.googleapis.com generativelanguage.googleapis.com \
  --project="$PROJECT_ID" --quiet

echo "Creating Gemini-restricted API key '${KEY_DISPLAY_NAME}' in project '${PROJECT_ID}'..."
CREATE_JSON="$(gcloud services api-keys create \
  --project="$PROJECT_ID" \
  --display-name="$KEY_DISPLAY_NAME" \
  --api-target=service=generativelanguage.googleapis.com \
  --format=json 2>/dev/null)"

KEY_RESOURCE_NAME="$(node -e '
  const raw = fs.readFileSync(0, "utf8");
  const data = JSON.parse(raw);
  const name = (data.response && data.response.name) || data.name || "";
  process.stdout.write(name);
' <<< "$CREATE_JSON")"

if [[ -z "$KEY_RESOURCE_NAME" ]]; then
  echo "Error: Failed to parse created API key resource name from gcloud output." >&2
  exit 1
fi

if [[ "$KEY_RESOURCE_NAME" == operations/* ]]; then
  OP_JSON="$(gcloud services operations wait "$KEY_RESOURCE_NAME" --format=json)"
  KEY_RESOURCE_NAME="$(node -e '
    const raw = fs.readFileSync(0, "utf8");
    const data = JSON.parse(raw);
    const name = (data.response && data.response.name) || "";
    process.stdout.write(name);
  ' <<< "$OP_JSON")"
fi

KEY_STRING="$(gcloud services api-keys get-key-string "$KEY_RESOURCE_NAME" --format="value(keyString)")"
if [[ -z "$KEY_STRING" ]]; then
  echo "Error: Failed to retrieve API key string." >&2
  exit 1
fi

touch "$ENV_FILE"
chmod 600 "$ENV_FILE"

TMP_GEMINI_KEY="$KEY_STRING" TMP_GEMINI_KEY_NAME="$KEY_RESOURCE_NAME" node -e '
  const fs = require("fs");
  const envPath = process.argv[1];
  const keyVal = process.env.TMP_GEMINI_KEY;
  const keyName = process.env.TMP_GEMINI_KEY_NAME;
  const existing = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
  const lines = existing
    .split(/\r?\n/)
    .filter((l) => l.length > 0 && !l.startsWith("GEMINI_API_KEY=") && !l.startsWith("GEMINI_API_KEY_NAME="));
  lines.push(`GEMINI_API_KEY=${keyVal}`);
  lines.push(`GEMINI_API_KEY_NAME=${keyName}`);
  fs.writeFileSync(envPath, lines.join("\n") + "\n", { mode: 0o600 });
' "$ENV_FILE"

echo "Success: Wrote GEMINI_API_KEY and GEMINI_API_KEY_NAME to ${ENV_FILE} (mode 600)."
echo "Resource: ${KEY_RESOURCE_NAME}"
