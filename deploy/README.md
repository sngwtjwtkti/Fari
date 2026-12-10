# Run Fari's engine on a server

Chosen host: **Contabo Cloud VPS 6** (6 vCPU, 12 GB RAM, 100 GB NVMe, x86, no setup fee).
Any Ubuntu 22.04/24.04 x86 server with 4+ cores and 8+ GB RAM works the same way.

1. Order the server with **Ubuntu 24.04**, and set a root password.
2. Connect: on a Mac open Terminal, on Windows open PowerShell, then `ssh root@YOUR_SERVER_IP`.
3. Make a read-only key for the private repo and print its public half:
   ```
   ssh-keygen -t ed25519 -N "" -f ~/.ssh/fari -q && cat ~/.ssh/fari.pub
   ```
   The printed line (starts with `ssh-ed25519`) is public and safe to share. It gets added to the repo as a read-only deploy key.
4. Download Fari and install the worker (it asks for the keys, hidden as you type):
   ```
   GIT_SSH_COMMAND="ssh -i ~/.ssh/fari -o StrictHostKeyChecking=accept-new" git clone git@github.com:sngwtjwtkti/Fari.git /opt/fari && bash /opt/fari/deploy/install.sh
   ```
5. Check it: `docker logs -f fari-worker`

Update to the newest code later:
```
cd /opt/fari && GIT_SSH_COMMAND="ssh -i ~/.ssh/fari" git pull && bash deploy/install.sh
```
Keys live in `/etc/fari/worker.env` (root only). Delete that file and run install.sh again to change them.
