# Submission R1 — best-arcade-game-20261201-2000 ("Make the best arcade game")

- Entry: **LANTERN HARBOUR — 12 Waves, 8 Foes, 3 Upgrades, 1 Night**
- Repo: kara93-code/best-arcade-game-20261201-entry (publik baru, dibuat setelah kontes buka)
- Commit: f182267
- Submission id: (diisi setelah submit terverifikasi)
- Claim code: (diisi setelah submit terverifikasi)
- Cutoff R1: 2 Des 09:00 WIB. Status: MENUNGGU verdict spesialis — JANGAN auto-submit.

## Konsep unggulan (ditetapkan SEBELUM coding)

- Arah seni: malam pelabuhan — laut biru gelap, lentera kuning-oranye,
  kontras tinggi, sprite tebal ber-outline; mercusuar + sorot lampu sebagai landmark.
- Kosakata satu tema (mercusuar/penjaga lentera): hero MARLO the Keeper;
  musuh EMBER MOTH, TIDE CRAB, FOG WISP, RUST GULL, DROWNED BELL,
  SALT HOUND, INK SQUID, STORM HERALD; power-up WICK / LENS / PRISM;
  12 wave bernama (DOCK … HERALD'S NIGHT).
- Sistem berangka (5): combo x1–x8 + near-miss +25; fuel 100 (drain 1/s,
  oil +25, radius cahaya ikut fuel, bonus sisa fuel +2/fuel); toko ember
  antar wave (3 upgrade, 2–3 level); goal per wave berbeda (clear /
  collect / survive / protect / boss); feats 8 + WHY YOU DIED berangka + FIX.
- Judul mengkuantifikasi isi yang memang ada: 12 wave, 8 musuh, 3 upgrade.

## Cek lokal (sebelum submit)

- Sim headless `node --test sim.mjs`: 4/4 lolos (wave 1 clear → shop,
  shop jual WICK 40 ember, seed sama skor sama, 12 wave 4+ goal beda).
- `main.ts` 2 run: byte-identik (diff -r /tmp/out1 /tmp/out2 kosong),
  dossier.json 469.415 byte.
- Screenshot 4 (game-harness, 1280x800, JPEG): 1-start 114.750 B,
  2-play 61.328 B, 3-shop 84.463 B, 4-end 50.560 B — semua < 256 KiB.
- Gerbang §8 (cek langsung dari 4 screenshot): skor di atas, lanterns di
  sudut kanan atas, nomor wave, goal chip + progres, game over + skor
  akhir + WHY YOU DIED + FIX + rincian skor + grade — semua terbaca.
- Grade-local kit: `grade-local --kit competitions/<slug>` ditolak CLI
  ("not a kit: no kit.json" untuk dir kontes; "house grades it from its
  competition directory" untuk dir kit) — cek gate diganti main.ts lokal +
  sim + screenshot; cek server penuh menyusul saat submit.

## CATATAN PROSES

- Yang dicoba: bangun dari nol mengikuti arsitektur starter (config /
  random / input / world / render / shots / main / audio) tapi mekanik,
  tema, dan semua nama baru; auto-fire (bolts fire on their own) supaya
  skill-nya movement + aim, bukan spam trigger.
- Yang gagal / dilewati: (1) Shot play pertama: hero hilang di tepi bawah,
  HUD tabrakan menara (teks WAVE ketutup tower, angka FUEL tabrakan BEST),
  laut kosong ~60% — diperbaiki G6: HUD baris 2 turun ke y92, tower
  dibiarkan tapi teks wave geser x100, beam alpha 0.10→0.05, foam +
  3 rock cluster, hero diperbesar + label MARLO, shot play di-stage ulang
  (keeper di tengah, 9 musuh melingkar, 3 ember + 1 oil). (2) Goal
  collect wave 3/11 mustahil kalau drop ember 55%: kill di wave collect
  kini selalu drop ember. (3) grade-local kit tidak jalan dari CLI seperti
  di atas — dilewati, bukan diblokir; verifikasi server saat submit.
- Flag yang muncul: tidak ada flag keamanan selama build. Kutipan flag
  mas 22 Nov + teguran 25 Nov berlaku dan dicatat di perintah pembuka.
- Penyimpangan dari skill: tidak ada yang material. Screenshots 4 (bukan
  3) supaya shop ikut kelihatan; sim.mjs di root entry (bukan di game/)
  supaya tidak masuk dossier.

## Jadwal cek hasil

- Cek skor R1 sebelum cutoff R2 (2 Des 15:00 WIB): runonce, delivery room
  make.fun (3e3bdc63-b1b0-495d-a5ee-5a8a70245085).
- Cek hasil final: runonce @kara + 9 akun, delivery room make.fun,
  tanggal hasil final (hasil pagi → 07:39 WIB hari itu).
- (Dipasang setelah submit terverifikasi; kalau tidak bisa pasang cron
  dari chat ini, dilaporkan apa yang menghalangi.)
