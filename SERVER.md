# SERVER.md — bish.uz serveri holati

> Holat: **2026-12-04** dagi tekshiruv bo'yicha.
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
| Node.js / npm | 22.23.5 (LTS) | o'rnatilgan, hozir **ishlatilmaydi** (NodeSource apt reposi, quyida) |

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

Boshqa muhim xizmatlar: `fail2ban`, `unattended-upgrades`, `cron`, `rsyslog`.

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
- Foydalanuvchilar: `root` (admin), `deploy` (faqat deploy skripti), `ubuntu` (kira olmaydi, sudo huquqi yo'q).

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

## Node.js

- Manba: NodeSource apt reposi — `/etc/apt/sources.list.d/nodesource.list` (`node_22.x`),
  imzo kaliti `/etc/apt/keyrings/nodesource.gpg`.
- `unattended-upgrades` faqat xavfsizlik yangilanishlarini oladi. Node'ni yangilash:
  `apt update && apt install --only-upgrade nodejs`.
- Hozir serverda Node bilan ishlaydigan xizmat yo'q.
- Kerak bo'lmasa olib tashlash: `apt purge nodejs`, keyin yuqoridagi ikki faylni o'chirish.

## Telegram bot (myagent) — Vercel'ga ko'chirilgan

- 2026-12-04 da bot qisqa vaqt shu serverda ishladi (`/opt/myagent`, `myagent.service`,
  nginx `location /tg/webhook`), so'ng **Vercel'ga ko'chirildi** va serverdan to'liq o'chirildi:
  kod, `.env` (token `shred` bilan), systemd unit, nginx snippet va `myagent` foydalanuvchisi.
- Hozir bot Vercel'da: loyiha `myagent`, kodi GitHub `Ibodullayev567/myagent` (private),
  `main` ga push → Vercel avtomatik deploy qiladi.
  Webhook: `https://myagent-gray-alpha.vercel.app/tg/webhook`.
- `https://bish.uz/tg/webhook` endi 404 qaytaradi; nginx sozlamasi bot qo'shilishidan oldingi holatda.

## Zaxira nusxalar

- 2026-12-04 dagi o'zgarishlardan oldingi sozlamalar: `/root/backup-2026-12-04/` (ufw, fail2ban, ssh, sudoers).
- Bot (myagent) uchun nginx o'zgarishlaridan oldin/keyin: `/root/backup-2026-12-04-myagent/`
  (`mysite.nginx` — asl holat, `mysite.nginx.with-tg` — webhook qo'shilgan holat). Sir yo'q.
- Avtomatik zaxiralash (Contabo Auto Backup) **yoqilmagan**; tarifda 1 ta snapshot olish imkoniyati bor (hozircha olinmagan).
