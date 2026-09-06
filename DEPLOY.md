# Deploying CortexAI on the AWS Free Tier

A complete, start-from-nothing runbook. No prior AWS knowledge assumed.

**Time:** ~2 hours the first time. **Cost:** $0/month while you stay inside the Free Tier.

---

## 0. What you are building

```
                    ┌──────────── ONE CloudFront distribution ────────────┐
   Browser ─ https ─┤                                                     │
                    │  default  /*      →  S3 bucket   (the React SPA)    │
                    │  behavior /api/*  →  EC2 :80     (the gateway)      │
                    └──────────────────────┬──────────────────────────────┘
                                           │ http (inside AWS)
                                  ┌────────┴─────────┐
                                  │  EC2 t3.micro    │   docker compose
                                  │                  │
                                  │  gateway  :8000  │ ← only published port
                                  │  auth     :8001  │
                                  │  chat     :8002  │   private network,
                                  │  agent    :8003  │   not reachable from
                                  │  billing  :8004  │   the internet
                                  │  redis    :6379  │
                                  └────────┬─────────┘
                                           │
            MongoDB Atlas M0  ·  Qdrant Cloud  ·  S3  ·  Firebase
            Groq · Gemini · OpenRouter · Tavily · Razorpay
```

### Why one CloudFront distribution and not two

Your app puts the session in an `httpOnly` cookie and the frontend calls the API with
`credentials: "include"`. That only works cleanly when the SPA and the API share one
origin. Serving the SPA from `d123.cloudfront.net` while the API sits on
`http://13.2.3.4:8000` would mean cross-site cookies, `SameSite=None`, and a `Secure`
cookie the browser refuses to send over plain HTTP. The symptom is a login that appears
to succeed followed by a 401 on every request after it.

Putting both behind one distribution makes them the same origin. You get free HTTPS, you
do not have to buy a domain, and `COOKIE_SAMESITE=lax` — the safer setting — works.

### What this costs

| Service | Free Tier allowance | This deployment uses |
|---|---|---|
| EC2 t3.micro | 750 h/month, 12 months | 730 h (one instance, always on) |
| EBS storage | 30 GB | 30 GB |
| Public IPv4 | 750 h/month, 12 months | 1 address |
| S3 | 5 GB + 20k GET | ~5 MB SPA + uploads |
| CloudFront | **1 TB/month, always free** | well under |
| Data transfer out | 100 GB/month | well under |
| **Total** | | **$0.00** |

> **What is *not* free, and why this guide avoids it:** ECS **Fargate** (~$9/month per
> service × 5 = $45), an Application Load Balancer (~$16/month), a NAT Gateway
> (~$32/month). Your existing `.github/workflows/deploy.yml` targets Fargate. Step 1.1
> disables it so it cannot fire and quietly bill you.

### Two different Free Tiers — check which one you have

- **Account created before 15 July 2025** → classic **12-month** Free Tier. Everything above applies.
- **Account created on or after 15 July 2025** → new **Free Plan**: up to $200 in credits,
  valid **6 months**, and the account is suspended at 6 months unless you upgrade to a
  Paid plan.

Check under **Billing and Cost Management → Free tier**. On the new plan you have plenty
of credit for this stack, but set a calendar reminder for month 5.

---

## Phase 1 — Prerequisites (30 min, no AWS yet)

### Step 1.1 — Stop the ECS pipeline from firing

Your repo already has a deploy workflow pointed at ECS Fargate. Open
`.github/workflows/deploy.yml` and replace its trigger block:

```yaml
# BEFORE
on:
 push:
   branches:
     - main

# AFTER
on:
  # DISABLED: this pipeline targets ECS Fargate (~$60/month, outside the Free Tier).
  # The Free Tier path is .github/workflows/deploy-ec2.yml. Manual runs only.
  workflow_dispatch:
```

Leave the rest of the file alone — it is a correct ECS pipeline and you may want it if
you outgrow one box.

### Step 1.2 — Put the code on GitHub

The project is not a git repository yet, and the EC2 box needs a way to pull code.

```bash
git init -b main
git add -A
git commit -m "chore: initial commit"
```

Create a **private** repo on github.com, then:

```bash
git remote add origin git@github.com:<you>/cortexai.git
git push -u origin main
```

Confirm nothing secret went up. `.gitignore` already covers `.env`,
`serviceAccountKey.json` and `*.pem`, but verify:

```bash
git ls-files | grep -Ei "\.env|serviceAccount|\.pem" || echo clean
```

If that prints anything but `clean`, **stop** and remove those files from the index
before pushing.

### Step 1.3 — Create the free managed datastores

Do not run MongoDB or Qdrant on the EC2 box. It has 1 GB of RAM and the five Node
services already need most of it.

**MongoDB Atlas** — <https://cloud.mongodb.com>

1. Create a free **M0** cluster (512 MB, free forever). Pick a region near your EC2 region.
2. **Database Access** → add a user, save the password.
3. **Network Access** → `0.0.0.0/0` for now. You narrow this to your Elastic IP in Step 4.4.
4. **Connect → Drivers** → copy the connection string. Insert the password and add the
   database name before the `?`:
   `mongodb+srv://user:pass@cluster0.xxxx.mongodb.net/cortexai?retryWrites=true&w=majority`

**Qdrant Cloud** — <https://cloud.qdrant.io>
Create the free 1 GB cluster. Copy the cluster URL (ends in `:6333`) and an API key.

**LLM providers** — the free tiers are enough to get started:

| Variable | Where to get it | Used by |
|---|---|---|
| `GROQ_API_KEY` | console.groq.com | chat + search agents |
| `GOOGLE_API_KEY` | aistudio.google.com | `gemini-2.5-flash` **and** `gemini-embedding-001` |
| `OPENROUTER_API_KEY` | openrouter.ai | coding agent (deepseek) |
| `TAVILY_API_KEY` | tavily.com | web search tool |

> These four names are not arbitrary, and they appear nowhere in your source code.
> `services/agent/config/llmModels.js` and `config/embeddings.js` construct each
> LangChain client with a model name only, so every SDK reads its key from its own
> conventional variable. A typo fails at the first agent call rather than at boot,
> which makes it an annoying bug to find later.

### Step 1.4 — Base64 your Firebase service account

The service account JSON must never be copied onto the server or baked into an image —
`backend/.dockerignore` blocks it deliberately. Encode it to a single line instead:

```powershell
# Windows PowerShell, run from backend/services/auth/
[Convert]::ToBase64String([IO.File]::ReadAllBytes("serviceAccountKey.json"))
```

Copy the entire output. That is your `FIREBASE_SERVICE_ACCOUNT_BASE64`.

---

## Phase 2 — AWS account setup (20 min)

### Step 2.1 — Set a budget alarm FIRST

Do this before creating anything billable.
**Billing and Cost Management → Budgets → Create budget**:

- Template: **Zero spend budget**
- Email: your address → Create

You now get an email the moment AWS charges you a single cent. Two budgets are free.
Also enable **Billing preferences → Alert preferences → Receive AWS Free Tier alerts**.

### Step 2.2 — Pick one region and never change it

Everything except CloudFront (which is global) must live in the *same* region.

Use the region closest to your users. This guide's examples use **`ap-south-1` (Mumbai)**,
since the project integrates Razorpay. Substitute your own region everywhere you see it.
Set it in the console's top-right region picker and leave it alone.

### Step 2.3 — Create an IAM user for yourself

Never use the root account for daily work.

**IAM → Users → Create user**

- Name: `cortexai-admin`
- ✅ Provide user access to the AWS Management Console
- Permissions → **Attach policies directly** → `AdministratorAccess`
- Create, then **Security credentials → Create access key → Command Line Interface (CLI)**
- Download the CSV. This is the only time the secret is shown.

Now fix your local CLI — it currently fails with `InvalidClientTokenId`:

```bash
aws configure
# AWS Access Key ID:     <from the CSV>
# AWS Secret Access Key: <from the CSV>
# Default region name:   ap-south-1
# Default output format: json

aws sts get-caller-identity
```

That last command must print your account ID and the `cortexai-admin` ARN. If it still
errors, the keys are wrong — regenerate them.

### Step 2.4 — Create the uploads bucket and a least-privilege app user

The agent service writes user uploads to S3. This is a **different** bucket from the one
that serves your frontend.

```bash
export AWS_REGION=ap-south-1
export UPLOADS_BUCKET=cortexai-uploads-$(date +%s)   # bucket names are globally unique
echo "uploads bucket: $UPLOADS_BUCKET"

aws s3api create-bucket \
  --bucket "$UPLOADS_BUCKET" \
  --region "$AWS_REGION" \
  --create-bucket-configuration LocationConstraint="$AWS_REGION"
```

> `--create-bucket-configuration` is required in every region **except** `us-east-1`,
> where including it is an error. Drop the flag if you chose `us-east-1`.

The app should never hold admin keys, so give it its own user scoped to that one bucket:

```bash
aws iam create-user --user-name cortexai-app

printf '%s\n' '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
    "Resource": "arn:aws:s3:::'"$UPLOADS_BUCKET"'/*"
  }]
}' > /tmp/s3-policy.json

aws iam put-user-policy \
  --user-name cortexai-app \
  --policy-name cortexai-uploads \
  --policy-document file:///tmp/s3-policy.json

aws iam create-access-key --user-name cortexai-app
```

Save the `AccessKeyId` and `SecretAccessKey` from that last command — they become
`AWS_ACCESS_KEY_ID` and `AWS_SECRET_KEY` in your env file.

> Note the name: `AWS_SECRET_KEY`, **not** `AWS_SECRET_ACCESS_KEY`. That is what
> `services/agent/config/s3.js` actually reads. Using the standard name silently
> produces an unauthenticated client and every upload fails.

---

## Phase 3 — Launch the EC2 instance (20 min)

### Step 3.1 — Create a key pair

**EC2 → Key Pairs → Create key pair**

- Name: `cortexai-key`
- Type: **RSA**, Format: **.pem**
- Create — the browser downloads `cortexai-key.pem` once. Losing it means losing SSH access.

Move it somewhere safe and lock down permissions:

```powershell
# PowerShell
mkdir -Force $HOME\.aws-keys
Move-Item ~\Downloads\cortexai-key.pem $HOME\.aws-keys\
icacls "$HOME\.aws-keys\cortexai-key.pem" /inheritance:r /grant:r "$($env:USERNAME):(R)"
```

The `icacls` line matters. OpenSSH on Windows refuses a key file that other users can
read, with `UNPROTECTED PRIVATE KEY FILE`.

### Step 3.2 — Create the security group

**EC2 → Security Groups → Create security group**

- Name: `cortexai-sg`, VPC: the default one
- **Inbound rules:**

| Type | Port | Source | Why |
|---|---|---|---|
| SSH | 22 | **My IP** | your admin access only |
| HTTP | 80 | see below | CloudFront reaching the gateway |

For the HTTP rule, set Source to **Custom** and type `pl-` — a dropdown appears. Choose
**`com.amazonaws.global.cloudfront.origin-facing`**. That is an AWS-managed prefix list of
every CloudFront edge IP, updated automatically and free. It means nobody can reach your
gateway by typing the raw IP; only CloudFront can.

> If that fails with a rules-quota error, use `0.0.0.0/0` on port 80 for now and come
> back to it. The prefix list counts as ~55 rules against a default quota of 60.

Leave outbound as-is (all traffic allowed) — the services need to reach Atlas, Qdrant and
the LLM APIs.

### Step 3.3 — Launch the instance

**EC2 → Instances → Launch an instance**

| Field | Value |
|---|---|
| Name | `cortexai-prod` |
| AMI | **Ubuntu Server 24.04 LTS (x86_64)** — must say *Free tier eligible* |
| Instance type | **t3.micro** — if it is not marked *Free tier eligible* in your region, pick **t2.micro** instead (same 1 GB RAM) |
| Key pair | `cortexai-key` |
| Network → Security group | **Select existing** → `cortexai-sg` |
| Storage | change 8 GiB → **30 GiB**, gp3 |

Then expand **Advanced details** and set two things:

1. **Credit specification → `standard`**

   > This one genuinely matters. T3 instances default to **`unlimited`** CPU credits: when
   > you exhaust the baseline burst allowance, AWS keeps the CPU fast and *charges you*
   > (~$0.05 per vCPU-hour). Docker builds will exhaust it. `standard` throttles instead
   > of billing, which is what you want on a Free Tier account. T2 instances already
   > default to `standard`.

2. **User data** — paste the entire contents of `deploy/ec2-bootstrap.sh`.

   It installs Docker + Compose v2, creates a 4 GB swap file, caps container log sizes,
   and schedules a weekly image prune. The swap is not optional: `npm ci` for the agent
   service (LangChain + langgraph + pdf-parse) peaks above 1 GB, and without swap the
   build is OOM-killed with an unhelpful `exit 137`.

Launch it.

### Step 3.4 — Attach an Elastic IP

Without this, the public IP changes every time you stop and start the instance, and your
CloudFront origin silently breaks.

**EC2 → Elastic IPs → Allocate Elastic IP address** → Allocate → select it →
**Actions → Associate** → choose `cortexai-prod`.

> An Elastic IP **attached to a running instance** is covered by the Free Tier's 750
> hours/month of public IPv4. An **unattached** one is billed at ~$3.60/month. If you
> ever terminate the instance, release the Elastic IP too.

Record it:

```bash
export EC2_IP=<your.elastic.ip>
```

### Step 3.5 — Connect

```bash
ssh -i "$HOME/.aws-keys/cortexai-key.pem" ubuntu@$EC2_IP
```

First boot takes ~3 minutes. Watch the bootstrap finish:

```bash
sudo tail -f /var/log/cloud-init-output.log
# ready when /var/log/cortexai-bootstrap-done exists
```

Then log out and back in (so your `docker` group membership applies) and verify:

```bash
docker --version && docker compose version && free -h
```

`free -h` should show a 4.0 GB swap line.

---

## Phase 4 — Deploy the backend (25 min)

### Step 4.1 — Give the box read-only access to your repo

On the EC2 instance:

```bash
ssh-keygen -t ed25519 -C "cortexai-ec2" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub
```

Copy that public key. In your GitHub repo: **Settings → Deploy keys → Add deploy key**,
paste it, leave *Allow write access* **unchecked**, add.

A deploy key is scoped to this one repo and read-only — much safer than putting a
personal access token on a server.

### Step 4.2 — Clone and configure

```bash
git clone git@github.com:<you>/cortexai.git ~/cortexai
cd ~/cortexai/deploy

cp env.production.example .env.production
chmod 600 .env.production
nano .env.production
```

Fill in every value from Phase 1 and Phase 2. Leave `FRONTEND_URL` as the placeholder for
now — you do not have a CloudFront domain yet; you come back for it in Step 6.4.

Generate the internal key on the box:

```bash
openssl rand -hex 32     # paste into INTERNAL_API_KEY
```

Save with `Ctrl+O`, `Enter`, `Ctrl+X`.

### Step 4.3 — Build and start

Building all five images at once on 1 GB of RAM is asking for trouble. Build them one at
a time, then start:

```bash
cd ~/cortexai/deploy
for s in auth chat billing gateway agent; do
  echo "=== building $s ==="
  docker compose -f docker-compose.prod.yml build "$s" || break
done

docker compose -f docker-compose.prod.yml up -d
```

The `agent` build is the slow one — several minutes on a t3.micro. That is normal.

Check everything came up:

```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs --tail=40
curl -i http://localhost/
```

That `curl` should return `{"message":"hello from gateway v5"}`.

In the logs you want to see `redis connected`, `db connected` from each service, and from
auth: `session cookie: sameSite=lax secure=true`.

### Step 4.4 — Lock down Atlas

Back in MongoDB Atlas → **Network Access**: delete the `0.0.0.0/0` entry and add your
Elastic IP as `<EC2_IP>/32`. Confirm the services reconnect:

```bash
docker compose -f docker-compose.prod.yml restart
docker compose -f docker-compose.prod.yml logs --tail=20 auth
```

---

## Phase 5 — Deploy the frontend to S3 (15 min)

Run these on your **local machine**, not the EC2 box.

### Step 5.1 — Create the website bucket

```bash
export AWS_REGION=ap-south-1
export SITE_BUCKET=cortexai-site-$(date +%s)
echo "site bucket: $SITE_BUCKET"

aws s3api create-bucket \
  --bucket "$SITE_BUCKET" --region "$AWS_REGION" \
  --create-bucket-configuration LocationConstraint="$AWS_REGION"

# The SPA is public content, so the bucket serves it publicly.
aws s3api delete-public-access-block --bucket "$SITE_BUCKET"

aws s3 website "s3://$SITE_BUCKET" \
  --index-document index.html \
  --error-document index.html
```

> `--error-document index.html` is what makes client-side routing work. React Router
> owns paths like `/chat/123`, but S3 has no such object and would return 404. Pointing
> the error document at `index.html` hands the URL back to the router.
>
> This is also *why* we use the S3 **website endpoint** rather than CloudFront's own
> "custom error pages" feature: custom error responses apply to the whole distribution,
> so a 401 from your auth API would be rewritten into `index.html` with a `200`. That
> would break login in a way that is very hard to diagnose.

Make the objects readable:

```bash
printf '%s\n' '{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "PublicReadForWebsite",
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::'"$SITE_BUCKET"'/*"
  }]
}' > /tmp/site-policy.json

aws s3api put-bucket-policy --bucket "$SITE_BUCKET" --policy file:///tmp/site-policy.json
```

Note the website endpoint — you need it in Phase 6:

```
http://<SITE_BUCKET>.s3-website.ap-south-1.amazonaws.com
```

(In `us-east-1` the format is `.s3-website-us-east-1.amazonaws.com`, with a hyphen.)

### Step 5.2 — Build and upload

Create `frontend/.env.production`:

```
VITE_SERVER_URL=
VITE_FIREBASE_API_KEY=<your firebase web api key>
VITE_RAZORPAY_KEY_ID=<your razorpay key id>
```

> `VITE_SERVER_URL` is deliberately **empty**. `streamMessage.js` does
> `import.meta.env.VITE_SERVER_URL ?? ""` and `utils/axios.js` passes it straight to
> `baseURL`, so an empty value makes every call relative — `/api/agent/chat` — which
> CloudFront routes to your EC2 box on the same origin. Setting it to the CloudFront
> URL would also work, but relative keeps the build portable between environments.

Build and upload:

```bash
cd frontend
npm install
npm run build

aws s3 sync dist "s3://$SITE_BUCKET" --delete
```

---

## Phase 6 — CloudFront: tie it together (25 min)

This is the step that makes HTTPS, cookies and the SPA all work at once. Take it slowly.

### Step 6.1 — Create the distribution

**CloudFront → Create distribution**

**Origin:**

| Field | Value |
|---|---|
| Origin domain | Paste the **S3 website endpoint** from Step 5.1 — do *not* pick the bucket from the dropdown |
| Protocol | **HTTP only** |

> Picking the bucket from the dropdown selects the REST endpoint, which does not do the
> `index.html` fallback and will break your routes. Paste the `s3-website-...` hostname
> as a custom origin. CloudFront will then show it as a "custom origin", which is correct.

**Default cache behavior:**

| Field | Value |
|---|---|
| Viewer protocol policy | **Redirect HTTP to HTTPS** |
| Allowed HTTP methods | GET, HEAD |
| Cache policy | **CachingOptimized** |
| Compress objects automatically | Yes |

**Settings:**

- Price class: **Use only North America and Europe** if you want to minimise cost, or
  *All edge locations* for best global latency. Both fit within the 1 TB free tier.
- WAF: **Do not enable** — AWS WAF is not free (~$5/month per web ACL).
- Default root object: `index.html`

Create it. Deployment takes 5–15 minutes. Note the domain — `dXXXXXXXX.cloudfront.net`.

### Step 6.2 — Add the EC2 origin

**Your distribution → Origins → Create origin**

| Field | Value |
|---|---|
| Origin domain | your Elastic IP, e.g. `13.201.45.67` |
| Protocol | **HTTP only** |
| HTTP port | `80` |
| Name | `ec2-gateway` |

Expand **Additional settings**:

- **Response timeout: `60`** seconds (up from the default 30).

  > CloudFront counts this as the gap between packets of a streaming response, not the
  > total duration. Your agent streams SSE tokens, so a long pause *before the first
  > token* is what can trip it. 60 is the console maximum; a higher value requires a
  > support request.

### Step 6.3 — Add the `/api/*` behavior

**Your distribution → Behaviors → Create behavior**

| Field | Value |
|---|---|
| Path pattern | `/api/*` |
| Origin | `ec2-gateway` |
| Viewer protocol policy | Redirect HTTP to HTTPS |
| Allowed HTTP methods | **GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE** |
| Cache policy | **CachingDisabled** |
| Origin request policy | **AllViewerExceptHostHeader** |
| **Compress objects automatically** | **No** |

Every one of those five bolded values is load-bearing:

- **All HTTP methods** — the default GET/HEAD would make every login and chat POST fail with 403.
- **CachingDisabled** — otherwise CloudFront caches one user's API response and serves it to another.
- **AllViewerExceptHostHeader** — this is what forwards the session **cookie** to your
  gateway. The default cache policy strips cookies, and login would break silently.
- **Compress: No** — CloudFront's compression buffers the response body. On a
  `text/event-stream` that turns your token-by-token stream into one delivery at the end.
  Your `proxyWithHeader.js` already carries a warning about exactly this failure mode at
  the proxy layer; the same hazard exists at the CDN layer.

Save and wait for the distribution to redeploy.

### Step 6.4 — Point the backend at the CloudFront domain

Back on EC2:

```bash
cd ~/cortexai/deploy
nano .env.production
# FRONTEND_URL=https://dXXXXXXXX.cloudfront.net      <- no trailing slash

docker compose -f docker-compose.prod.yml up -d
```

### Step 6.5 — Authorize the domain in Firebase

Easy to miss, and Google sign-in fails without it with an `auth/unauthorized-domain` error.

**Firebase Console → Authentication → Settings → Authorized domains → Add domain** →
`dXXXXXXXX.cloudfront.net`

---

## Phase 7 — Verify

```bash
export CF=https://dXXXXXXXX.cloudfront.net

# 1. SPA loads
curl -sI "$CF/" | head -1                      # 200

# 2. Client-side route falls back to index.html rather than 404
curl -sI "$CF/some/deep/route" | head -1       # 200

# 3. API reaches the gateway through CloudFront
curl -s "$CF/api/me" -i | head -3              # 401 - correct, you are not logged in

# 4. The API is NOT cached
curl -sI "$CF/api/me" | grep -i "x-cache"      # Miss from cloudfront
```

Then in the browser, with DevTools open:

1. Load `$CF` — the SPA renders.
2. Sign in. **Application → Cookies** should show `session` with `Secure ✓`, `HttpOnly ✓`,
   `SameSite = Lax`, on the CloudFront domain.
3. Send a chat message. In the **Network** tab, `/api/agent/chat` should show tokens
   arriving progressively. If the whole reply lands at once at the end, something is
   buffering — recheck **Compress: No** in Step 6.3.

Watch the server side while you test:

```bash
ssh -i "$HOME/.aws-keys/cortexai-key.pem" ubuntu@$EC2_IP \
  'cd ~/cortexai/deploy && docker compose -f docker-compose.prod.yml logs -f'
```

---

## Phase 8 — Shipping updates

### Manual (works immediately)

Backend:

```bash
ssh -i "$HOME/.aws-keys/cortexai-key.pem" ubuntu@$EC2_IP
cd ~/cortexai && git pull
cd deploy && docker compose -f docker-compose.prod.yml up -d --build
```

Frontend:

```bash
cd frontend && npm run build
aws s3 sync dist "s3://$SITE_BUCKET" --delete
aws cloudfront create-invalidation --distribution-id <DIST_ID> --paths "/*"
```

> The first 1,000 invalidation paths per month are free. `"/*"` counts as one path.

### Automated

`.github/workflows/deploy-ec2.yml` does all of the above on every push to `main`. It runs
your test suite first, SSHes in to rebuild the backend, and syncs the frontend to S3.

Add these repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `AWS_REGION` | `ap-south-1` |
| `AWS_ACCESS_KEY` | `cortexai-admin` access key (or a deploy-scoped user) |
| `AWS_SECRET_ACCESS_KEY` | its secret |
| `EC2_HOST` | your Elastic IP |
| `EC2_SSH_KEY` | full contents of `cortexai-key.pem`, `-----BEGIN` line included |
| `S3_BUCKET` | your `$SITE_BUCKET` |
| `CLOUDFRONT_DISTRIBUTION_ID` | e.g. `E1XXXXXXXXXXXX` |
| `VITE_FIREBASE_API_KEY` | Firebase web API key |
| `VITE_RAZORPAY_KEY_ID` | Razorpay key id |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Login succeeds, next request 401 | Cookie not reaching the gateway | Origin request policy on `/api/*` must be **AllViewerExceptHostHeader** (Step 6.3) |
| `auth/unauthorized-domain` on sign-in | CloudFront domain not whitelisted | Step 6.5 |
| Chat reply arrives all at once | Response buffering | **Compress: No** on `/api/*` (Step 6.3) |
| 502/504 on `/api/*` | Gateway down, or SG blocks CloudFront | `docker compose ps` on the box; check the port-80 rule |
| Container `exit 137` during build | Out of memory | `free -h` — swap missing. Re-run the swap block of `ec2-bootstrap.sh` |
| Deep links 404 | Wrong S3 origin | Origin must be the `s3-website-...` endpoint, not the REST endpoint (Step 6.1) |
| Everyone logged out after reboot | Redis lost its data | `docker volume ls` — the `cortexai_redis-data` volume must exist |
| Agent errors on first call | Provider key missing/misnamed | `GROQ_API_KEY`, `GOOGLE_API_KEY`, `OPENROUTER_API_KEY`, `TAVILY_API_KEY` |
| Uploads fail | Wrong S3 variable name | It is `AWS_SECRET_KEY`, not `AWS_SECRET_ACCESS_KEY` |
| Site is stale after deploy | CloudFront cache | `aws cloudfront create-invalidation --paths "/*"` |

Useful one-liners on the box:

```bash
cd ~/cortexai/deploy
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f agent
docker stats --no-stream
free -h && df -h /
```

---

## Known limitations of this setup

Honest list, so nothing surprises you later.

1. **CloudFront → EC2 is plain HTTP.** Traffic between the edge and your box is
   unencrypted over the public internet. The CloudFront prefix-list rule means only
   CloudFront can connect, but the hop itself is not encrypted. Fixing it properly needs
   a real domain plus a certificate on the origin.
2. **Single point of failure.** One box, no redundancy. A reboot is ~60 seconds of
   downtime; an AZ failure is longer.
3. **1 GB of RAM is tight.** Five Node services plus Redis idle around 750–900 MB.
   Swap absorbs spikes but swapping is slow. If the agent service gets OOM-killed under
   real load, `t3.small` (2 GB) at ~$15/month is the natural next step.
4. **Uploads are on ephemeral disk.** `services/agent/config/multer.js` writes to
   `services/agent/temp` inside the container. Anything not pushed to S3 before a restart
   is gone.
5. **Free Tier expires** — 12 months on the classic plan, 6 on the new one. Set a reminder.

---

## Tearing it all down

To stop every charge:

```bash
# 1. Terminate the instance
aws ec2 terminate-instances --instance-ids <i-xxxx>

# 2. Release the Elastic IP  (billed ~$3.60/month once unattached!)
aws ec2 release-address --allocation-id <eipalloc-xxxx>

# 3. Empty and delete the buckets
aws s3 rb "s3://$SITE_BUCKET"    --force
aws s3 rb "s3://$UPLOADS_BUCKET" --force

# 4. CloudFront: Disable the distribution in the console, wait for it to
#    finish deploying, then Delete.
```

Confirm with **Billing → Bills** the next day.
