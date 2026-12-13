#!/usr/bin/env bash
set -euo pipefail

KEY_RESOURCE_NAME=""
PROJECT_ID=""
GCLOUD_CONFIG=""
ENV_FILE=".env.local"

usage() {
  cat <<EOF
Usage: $(basename "$0") [options]

Revoke and delete the provisioned Gemini API key via gcloud and scrub
GEMINI_API_KEY / GEMINI_API_KEY_NAME from the env file.

Options:
  --key-name <RESOURCE>   Full API key resource name (projects/.../locations/global/keys/...)
  --project <ID>          Google Cloud project ID
  --config <NAME>         Named gcloud configuration to use
  --env-file <PATH>       Env file to read/scrub (default: ${ENV_FILE})
  --help                  Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --key-name)
      KEY_RESOURCE_NAME="${2:-}"
      shift 2
      ;;
    --project)
      PROJECT_ID="${2:-}"
      shift 2
      ;;
    --config)
      GCLOUD_CONFIG="${2:-}"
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
  echo "Error: gcloud CLI not found." >&2
  exit 1
fi

export CLOUDSDK_CORE_DISABLE_PROMPTS=1
if [[ -n "$GCLOUD_CONFIG" ]]; then
  export CLOUDSDK_ACTIVE_CONFIG_NAME="$GCLOUD_CONFIG"
fi

if [[ -z "$KEY_RESOURCE_NAME" && -f "$ENV_FILE" ]]; then
  KEY_RESOURCE_NAME="$(grep -E '^GEMINI_API_KEY_NAME=' "$ENV_FILE" | tail -n 1 | cut -d '=' -f 2- || true)"
fi

if [[ -z "$KEY_RESOURCE_NAME" ]]; then
  echo "Error: No GEMINI_API_KEY_NAME found in ${ENV_FILE} and --key-name not provided." >&2
  exit 1
fi

DELETE_ARGS=("$KEY_RESOURCE_NAME" "--quiet")
if [[ -n "$PROJECT_ID" ]]; then
  DELETE_ARGS+=("--project=$PROJECT_ID")
fi

echo "Deleting API key resource: ${KEY_RESOURCE_NAME}..."
gcloud services api-keys delete "${DELETE_ARGS[@]}"

if [[ -f "$ENV_FILE" ]]; then
  node -e '
    const fs = require("fs");
    const envPath = process.argv[1];
    const lines = fs.readFileSync(envPath, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.length > 0 && !l.startsWith("GEMINI_API_KEY=") && !l.startsWith("GEMINI_API_KEY_NAME="));
    fs.writeFileSync(envPath, lines.length ? lines.join("\n") + "\n" : "", { mode: 0o600 });
  ' "$ENV_FILE"
  echo "Scrubbed GEMINI_API_KEY and GEMINI_API_KEY_NAME from ${ENV_FILE}."
fi

echo "Cleanup complete."
