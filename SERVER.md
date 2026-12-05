# SERVER.md — bish.uz serveri holati

> Holat: **2026-12-05** dagi tekshiruv bo'yicha.
> Bu faylda faqat holat yozilgan. Parol, kalit, token va boshqa sirlar **yozilmaydi**.

## Umumiy

| | |
|---|---|
| Provayder | Contabo, tarif **Cloud VPS 4** (1 oylik) |
| Server nomi | `vmi3813295` |
| Mintaqa | Yevropa Ittifoqi (EU) |
| IPv4 | `77.216.186.181` |
| Resurslar | 4 vCPU, 7.8 GB RAM, 96 GB SSD (3% band), swap yo'q |
| Vaqt zonasi | Asia/Tashkent (UTC+5) |

## Operatsion tizim

| | |
|---|---|
| OS | Ubuntu 24.04.5 LTS |
| Yadro | 6.8.0-151-generic |
| Yangilanishlar | Avtomatik xavfsizlik yangilanishlari yoqilgan (`unattended-upgrades`) |

## O'rnatilgan dasturlar

| Dastur | Versiya | Holat |
|---|---|---|
| nginx | 1.24.0 | ishlayapti — veb-server |
| certbot | 2.9.0 | SSL sertifikatini avtomatik yangilaydi |
| fail2ban | 1.0.2 | ishlayapti — SSH himoyasi |
| ufw | 0.36.2 | yoqilgan — firewall |
| OpenSSH | 9.6p1 | ishlayapti |
| git | 2.43.0 | deploy uchun |
| rsync | 3.2.8 | deploy uchun |
| Python | 3.12.3 | tizim bilan keladi |
| Docker | 29.10.1 | o'rnatilgan, lekin **o'chirilgan** (konteyner yo'q) |
| Caddy | — | o'rnatilmagan |
| Node.js / npm | 22.23.5 (LTS) | ishlayapti — Telegram bot (`myagent.service`), NodeSource apt reposi |

## Domen va DNS

| | |
|---|---|
| Domen | `bish.uz` (registrator: sayt.uz, muddati 2027-12-03 gacha) |
| DNS | Cloudflare (`kellen.ns.cloudflare.com`, `raegan.ns.cloudflare.com`) |
| `bish.uz` | A yozuv → `77.216.186.181`, Cloudflare proxy yoqilgan (to'q sariq bulut) |
| `www.bish.uz` | Cloudflare proxy orqali; Redirect Rule bilan `https://bish.uz` ga 301 yo'naltiriladi |
| MX, TXT, CAA | yo'q |

Proxy yoqilgani uchun tashqaridan domen serverning IP'si emas, Cloudflare IP'lari bilan ko'rinadi.

Cloudflare sozlamalari: SSL/TLS rejimi **Full (strict)**, Universal SSL sertifikati (avtomatik yangilanadi), Bot Fight Mode yoqilgan.

## Ishlab turgan xizmatlar va portlar

| Xizmat | Port | Kimga ochiq |
|---|---|---|
| ssh (OpenSSH) | 22/tcp | hammaga (faqat kalit bilan kiriladi) |
| nginx | 80/tcp, 443/tcp | faqat Cloudflare IP'lariga (ufw) |
| systemd-resolved | 53 | faqat server ichida (127.0.0.53) |
| myagent (Telegram bot, Node) | 3000/tcp | faqat server ichida (127.0.0.1), tashqariga nginx `/tg/webhook` orqali |

Boshqa muhim xizmatlar: `fail2ban`, `unattended-upgrades`, `cron`, `rsyslog`, `myagent`.

## Firewall (ufw)

- Kiruvchi: hammasi yopiq, faqat ruxsat berilganlar ochiq.
- `22/tcp` — hammaga.
- `80,443/tcp` — faqat Cloudflare diapazonlari (15 ta IPv4 + 7 ta IPv6, izohi `Cloudflare`).
- Cloudflare ro'yxati manbasi: <https://www.cloudflare.com/ips/>. Ro'yxat o'zgarsa, ufw qoidalarini yangilash kerak.

## Sayt (nginx)

| | |
|---|---|
| Sayt papkasi | `/var/www/mysite` |
| Sayt sozlamasi | `/etc/nginx/sites-enabled/mysite` |
| Begona domen/IP so'rovlari | `/etc/nginx/sites-enabled/00-default-deny` (javob bermaydi) |
| Haqiqiy tashrifchi IP'si | `/etc/nginx/conf.d/cloudflare-realip.conf` |
| So'rov cheklovi | `/etc/nginx/conf.d/rate-limit.conf` — bitta IP'dan 10 so'rov/soniya (burst 20), oshsa 429 |
| Himoya sarlavhalari | `/etc/nginx/snippets/security-headers.conf` (HSTS, CSP va boshqalar) |
| HTTP → HTTPS | 301 yo'naltirish |

## SSL (server tomoni)

- Let's Encrypt sertifikati: `bish.uz`, `www.bish.uz`. Muddati 2027-03-03 gacha.
- Avtomatik yangilanadi (`certbot.timer` yoqilgan).

## Avtodeploy (GitHub Actions)

1. `main` ga push → `.github/workflows/deploy.yml` ishga tushadi.
2. Actions serverga `deploy` foydalanuvchisi sifatida SSH orqali ulanadi.
3. Bu kalit faqat bitta buyruqqa ruxsat beradi: `/opt/deploy/deploy-mysite.sh`.
4. Skript GitHub'dan kodni oladi (`/opt/deploy/mysite`), faqat sayt fayllarini `/var/www/mysite` ga ko'chiradi va fayl havolalariga versiya qo'shadi (kesh yangilanishi uchun).

- Sirlar faqat GitHub Secrets'da: `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` (qiymatlari bu yerda yo'q).
- O'rtacha vaqt: push'dan jonli saytgacha ~10–12 soniya.
- Qo'lda ishga tushirish: GitHub → Actions → "Saytni yangilash" → Run workflow.

## Xavfsizlik

- SSH: faqat kalit bilan kirish; parol bilan kirish o'chirilgan; root faqat kalit bilan; X11Forwarding o'chiq.
  Sozlama: `/etc/ssh/sshd_config.d/00-xavfsizlik.conf`.
- fail2ban: `sshd` qamoqxonasi, `aggressive` rejim; 10 daqiqada 5 xato → 1 soat blok (takrorlansa 1 haftagacha oshadi).
  Sozlama: `/etc/fail2ban/jail.local`.
- Foydalanuvchilar: `root` (admin), `deploy` (faqat deploy skriptlari), `myagent` (tizim foydalanuvchisi, kira olmaydi — botni ishga tushiradi), `ubuntu` (kira olmaydi, sudo huquqi yo'q).
- sudoers: `deploy` faqat `/opt/deploy/install-myagent.sh` ni root sifatida ishga tushira oladi (`/etc/sudoers.d/myagent-deploy`).

## Loglarni qayerdan ko'rish

| Nima | Buyruq |
|---|---|
| Sayt tashriflari | `tail -f /var/log/nginx/access.log` |
| nginx xatolari | `tail -f /var/log/nginx/error.log` |
| Deploy tarixi | `tail /var/log/deploy-mysite.log` |
| SSH kirishlari | `journalctl -u ssh -n 50` |
| fail2ban (bloklanganlar) | `fail2ban-client status sshd` va `tail /var/log/fail2ban.log` |
| Avtomatik yangilanishlar | `cat /var/log/unattended-upgrades/unattended-upgrades.log` |
| Xizmat holati | `systemctl status nginx` (yoki `ssh`, `fail2ban`) |
| Firewall | `ufw status numbered` |
| Deploy ishlari (GitHub) | `gh run list --workflow deploy.yml` |
| Bot logi | `journalctl -u myagent -f` |
| Bot deploy tarixi | `tail /var/log/deploy-myagent.log` |
| Webhook holati | `cd /opt/myagent && sudo -u myagent node bot.js webhook-info` |

## Node.js

- Manba: NodeSource apt reposi — `/etc/apt/sources.list.d/nodesource.list` (`node_22.x`),
  imzo kaliti `/etc/apt/keyrings/nodesource.gpg`.
- `unattended-upgrades` faqat xavfsizlik yangilanishlarini oladi. Node'ni yangilash:
  `apt update && apt install --only-upgrade nodejs`.
- Node bilan ishlaydigan xizmat: `myagent.service` (Telegram bot). Node'ni olib tashlash botni to'xtatadi.

## Telegram bot (myagent) — shu serverda

- 2026-12-05 dan bot shu serverda ishlaydi (avval Vercel'da edi).
- Bot: `@todoist2_bot`. Kod: GitHub `Ibodullayev567/myagent` (private).
- Webhook: `https://bish.uz/tg/webhook` → Cloudflare → nginx (`location = /tg/webhook`, faqat POST) → `127.0.0.1:3000`.
  Telegram har so'rovda maxfiy sarlavha yuboradi; secret'siz so'rov 401 bilan rad etiladi.

| | |
|---|---|
| Ishchi papka | `/opt/myagent` (root:myagent, 750) |
| Sirlar | `/opt/myagent/.env` (640 root:myagent) — faqat serverda, repoda yo'q, deploy unga tegmaydi |
| systemd | `/etc/systemd/system/myagent.service` — `enabled`, `Restart=always`; server qayta yuklanganda o'zi ishga tushadi (2026-12-05 da reboot bilan tekshirilgan) |
| Foydalanuvchi | `myagent` (tizim, shell yo'q); unit himoyasi: `ProtectSystem=strict`, `ProtectHome`, `NoNewPrivileges` |
| Suhbat xotirasi | Upstash Redis (tashqi xizmat) |

`.env` dagi o'zgaruvchilar (qiymatlari bu yerda yo'q): `TELEGRAM_BOT_TOKEN`, `ANTHROPIC_API_KEY`,
`KV_REST_API_URL`, `KV_REST_API_TOKEN`, `OWNER_ID`, `WEBHOOK_URL`, `WEBHOOK_SECRET`, `HOST`, `PORT`.
`.env` o'zgarsa: `systemctl restart myagent`. `WEBHOOK_SECRET` o'zgarsa, keyin `set-webhook` ham kerak.

### Bot avtodeployi

1. `myagent` reposida `main` ga push → `.github/workflows/deploy.yml` ("Botni yangilash").
2. Actions `deploy@77.216.186.181` ga SSH bilan ulanadi; bu kalit faqat `/opt/deploy/deploy-myagent.sh` ni ishga tushira oladi.
3. Skript (`deploy` sifatida): `/opt/deploy/myagent` da `git fetch` (GitHub'dan faqat o'qish huquqli deploy key:
   `/home/deploy/.ssh/github_myagent`) → `npm ci --omit=dev --ignore-scripts` → `sudo /opt/deploy/install-myagent.sh`.
4. `install-myagent.sh` (root): `/opt/myagent` ga rsync (`.env`, `.git` chiqarib tashlanadi) → `systemctl restart myagent` → ishlayotganini tekshiradi.

- GitHub Secrets (`myagent` reposi): `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`. GitHub deploy key: "bish.uz server (read-only)".
- Muhim: serverdagi `/opt/deploy/*.sh` repodan avtomatik yangilanmaydi (root egasi, xavfsizlik uchun).
  Repodagi `deploy/` papkasidagi nusxa o'zgarsa, serverga qo'lda ko'chiriladi.
- Qo'lda: `sudo -u deploy /opt/deploy/deploy-myagent.sh --force` yoki GitHub → Actions → "Botni yangilash" → Run workflow.
- O'rtacha vaqt: push'dan yangilangan botgacha ~30 soniya.

### Vercel (zaxira)

- Vercel loyihasi `myagent` o'chirilmagan va push'da hali ham deploy bo'ladi, lekin webhook unga qaramaydi.
- Serverdan Vercel'ga qaytish: webhook'ni `https://myagent-gray-alpha.vercel.app/tg/webhook` ga o'rnatish
  (Vercel'dagi `WEBHOOK_SECRET` boshqa — u bilan birga o'rnatish kerak).

## Zaxira nusxalar

- 2026-12-04 dagi o'zgarishlardan oldingi sozlamalar: `/root/backup-2026-12-04/` (ufw, fail2ban, ssh, sudoers).
- Bot (myagent) uchun nginx o'zgarishlaridan oldin/keyin: `/root/backup-2026-12-04-myagent/`
  (`mysite.nginx` — asl holat, `mysite.nginx.with-tg` — webhook qo'shilgan holat). Sir yo'q.
- Bot webhook'i qo'shilishidan oldin/keyin (2026-12-05): `/root/backup-2026-12-05-myagent/` (`mysite.nginx`, `mysite.nginx.with-tg`). Sir yo'q.
- Avtomatik zaxiralash (Contabo Auto Backup) **yoqilmagan**; tarifda 1 ta snapshot olish imkoniyati bor (hozircha olinmagan).
