#!/bin/bash
# CortexAI - EC2 first-boot script (paste into "User data" when launching).
#
# Target AMI:  Ubuntu Server 24.04 LTS (x86_64), t3.micro
# Runs as root, once, on first boot. Takes ~3 minutes.
#
# Watch it live after you SSH in:   sudo tail -f /var/log/cloud-init-output.log
# Done when this exists:            /var/log/cortexai-bootstrap-done

set -euxo pipefail

# ── 1. swap ──────────────────────────────────────────────────────────────────
# t3.micro has 1 GB of RAM. Five Node containers idle at ~750 MB, and
# `npm ci` for the agent service (LangChain + langgraph + pdf-parse) peaks well
# above what is left. Without swap the build is OOM-killed, usually silently,
# and you get a "container exited 137" with no useful message.
if [ ! -f /swapfile ]; then
  fallocate -l 4G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  # Default 60 swaps too eagerly for a server; 10 keeps swap as a safety net.
  sysctl vm.swappiness=10
  echo 'vm.swappiness=10' > /etc/sysctl.d/99-swappiness.conf
fi

# ── 2. packages ──────────────────────────────────────────────────────────────
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl gnupg git

# ── 3. docker engine + compose v2, from Docker's own repo ────────────────────
# Ubuntu's packaged docker.io does not ship the `docker compose` subcommand.
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
  -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list

apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io \
                   docker-buildx-plugin docker-compose-plugin

systemctl enable --now docker

# Lets you run docker without sudo. Takes effect on your NEXT login.
usermod -aG docker ubuntu

# ── 4. keep the disk from filling ────────────────────────────────────────────
# Log rotation is also set per-service in docker-compose.prod.yml; this covers
# anything started outside compose.
cat > /etc/docker/daemon.json <<'JSON'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
JSON
systemctl restart docker

# Weekly prune of dangling images. Rebuilds leave the old layers behind and
# 30 GB disappears faster than you would expect.
cat > /etc/cron.weekly/docker-prune <<'CRON'
#!/bin/sh
docker image prune -af --filter "until=168h"
CRON
chmod +x /etc/cron.weekly/docker-prune

# ── 5. unattended security updates ───────────────────────────────────────────
apt-get install -y unattended-upgrades
dpkg-reconfigure -f noninteractive unattended-upgrades

touch /var/log/cortexai-bootstrap-done
echo "bootstrap complete"
