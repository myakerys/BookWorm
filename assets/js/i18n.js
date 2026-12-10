// English ⇄ Bahasa Indonesia for the shop pages (not the admin page).
// The pages are written in English; when Indonesian is picked, this file swaps the visible text
// in place (and keeps doing it as pages redraw), and swaps it back when English is picked again.
// Product titles, authors and customers' own notes are never changed.
// To translate new text: add the exact English sentence to T below.

const KEY = 'bw_lang';
export const lang = () => { try { return localStorage.getItem(KEY) === 'id' ? 'id' : 'en'; } catch { return 'en'; } };

const RP = '(Rp[\\d.,]+)';

/* exact sentences / labels */
const T = {
  // header + footer
  'Shop': 'Toko', 'Bundles': 'Paket', 'About': 'Tentang', 'Track order': 'Lacak pesanan', 'Cart': 'Keranjang',
  'Bookworm home': 'Beranda Bookworm', 'Search': 'Cari', 'Close search': 'Tutup pencarian',
  'Search books, authors or numbers': 'Cari judul, penulis, atau nomor',
  'Your bookworm era starts here.': 'Era bookworm kamu mulai di sini.',
  'Clip-on bookmarks': 'Pembatas buku clip-on', 'Magnetic bookmarks': 'Pembatas buku magnetik',
  'Track my order': 'Cek pesananku', 'Say hi': 'Ngobrol yuk', 'WhatsApp us': 'Chat kami di WhatsApp',
  // settings from the shop (as first set up)
  'Pre-order open 4–7 Dec 2026 · Pick-up 11 Dec at FIB A UB': 'Pre-order dibuka 4–7 Des 2026 · Ambil 11 Des di FIB A UB',
  'Pre-order open 5–8 Dec 2026 · Pick-up 11 Dec at FIB A UB': 'Pre-order dibuka 5–8 Des 2026 · Ambil 11 Des di FIB A UB',
  'Pre-order open 5–7 Dec 2026 · Pick-up 11 Dec at FIB A UB': 'Pre-order dibuka 5–7 Des 2026 · Ambil 11 Des di FIB A UB',
  'Self pick-up at FIB A UB': 'Ambil sendiri di FIB A UB',
  'Delivery within the UB area': 'Diantar di sekitar UB',
  'Free delivery around UB': 'Gratis antar di sekitar UB',
  'A small bookmark shop from Malang, made by readers for readers.': 'Toko pembatas buku kecil-kecilan dari Malang, dari pembaca buat pembaca.',
  'Every design starts from a book we love.': 'Tiap desain berawal dari buku yang kami suka banget.',
  // catalogue
  'Magnetic': 'Magnetik', 'Clip-on': 'Clip-on', 'Bundle': 'Paket', 'Mix': 'Campur',
  'Clips onto your page. Also your tie, tote or lanyard.': 'Tinggal jepit di halaman. Bisa juga di dasi, tote bag, atau lanyard.',
  'Folds over the page and holds with a magnet.': 'Dilipat di halaman, nempel pakai magnet.',
  'One of each. The most-picked combo.': 'Masing-masing satu. Kombo paling laris.',
  'Two clip-ons, any designs.': 'Dua clip-on, desain bebas.',
  'Two magnetics, any designs.': 'Dua magnetik, desain bebas.',
  'Your favourite character, quote or book.': 'Karakter, kutipan, atau buku favoritmu.',
  'Tell us the idea, or send your own design.': 'Ceritain idenya, atau kirim desainmu sendiri.',
  'Sold out': 'Habis', 'Describe it': 'Ceritain idemu', 'Customise': 'Custom', 'Add to cart': 'Masukin keranjang', 'your idea': 'idemu',
  'Choose designs': 'Pilih desain', 'Unavailable': 'Nggak tersedia', 'View cart': 'Lihat keranjang',
  'Close': 'Tutup', '· tap to zoom': '· ketuk buat zoom', '· point at it to zoom': '· arahin kursor buat zoom', '· pinch to zoom': '· cubit buat zoom', 'Close close-up': 'Tutup', 'Close-up': 'Tampilan dekat',
  'Previous': 'Sebelumnya', 'Next': 'Berikutnya', 'Decrease': 'Kurangi', 'Increase': 'Tambah', 'Quantity': 'Jumlah',
  'in cart': 'di keranjang', 'already in your cart': 'udah di keranjangmu', 'In your cart': 'Di keranjangmu', 'One less': 'Kurangi satu', 'One more': 'Tambah satu', 'Remove from cart': 'Hapus dari keranjang',
  'Back to the shop': 'Balik ke toko',
  // home
  'Bookworm · Magnetic & Clip-on Bookmarks': 'Bookworm · Pembatas Buku Magnetik & Clip-on',
  'Magnetic & clip-on bookmarks': 'Pembatas buku magnetik & clip-on',
  'Holds your page, then your fridge, tie and tote.': 'Penanda halamanmu, bisa nempel di kulkas, dasi, sampai tote bag.',
  'Still in use long after the last chapter.': 'Tetap kepakai walau bukunya udah tamat.',
  'Shop bookmarks': 'Belanja pembatas buku', 'Bundle & save': 'Paket hemat', 'Orders closed for now': 'Pesanan lagi ditutup',
  'Two ways to hold your place': 'Dua cara nandain halaman',
  'The shelf': 'Rak buku', 'Tap any design for a close-up.': 'Ketuk desainnya buat lihat lebih dekat.',
  'See all designs →': 'Lihat semua desain →',
  'Pick every design yourself. Add as many as you like.': 'Pilih sendiri semua desainnya. Tambah sebanyak yang kamu mau.',
  'How to order': 'Cara pesan',
  'Pick your designs': 'Pilih desainmu', 'Singles or bundles,': 'Satuan atau paket,', 'mixed in one cart.': 'campur di satu keranjang.',
  'Pay online': 'Bayar online', 'QRIS or transfer,': 'QRIS atau transfer,', 'then upload the proof.': 'terus upload buktinya.', 'QRIS or transfer, then upload the proof.': 'QRIS atau transfer, terus upload buktinya.',
  'We confirm': 'Kami konfirmasi', 'Your order number lands instantly.': 'Nomor pesananmu langsung muncul.',
  'We check it and confirm.': 'Kami cek, terus kami konfirmasi.',
  'Collect it': 'Ambil pesananmu', 'Pick up at FIB A UB,': 'Ambil di FIB A UB,', 'or get it delivered around UB.': 'atau diantar di sekitar UB.',
  'or delivered around UB.': 'atau diantar di sekitar UB.',
  'More than a bookmark': 'Lebih dari pembatas buku',
  'Magnets hold your page, and your grocery list too.': 'Magnetnya bisa nahan halaman bukumu, sama daftar belanjaanmu juga.',
  'Clip-ons ride on ties, lanyards and bag straps.': 'Clip-on bisa nempel di dasi, lanyard, dan tali tas.',
  'Find yours': 'Cari punyamu', 'About us': 'Tentang kami',
  // the Bookworm app (footer button + how-to sheet)
  'Get the Bookworm app': 'Pasang aplikasi Bookworm',
  'No download needed.': 'Nggak perlu download.',
  'No download, no app store. It’s on your home screen in seconds.': 'Nggak perlu download, nggak perlu app store. Dalam hitungan detik langsung ada di layar HP-mu.',
  'Track this order in one tap': 'Cek pesanan ini sekali ketuk', 'Get the Bookworm app. No download needed.': 'Pasang aplikasi Bookworm. Nggak perlu download.',
  'Get the app': 'Pasang aplikasinya',
  'Get updates on this order': 'Dapetin kabar pesanan ini', 'Updates are on': 'Notifikasi udah nyala', 'Notifications are blocked': 'Notifikasi diblokir',
  'Add the Bookworm app to get a notification when it’s ready. No download needed.': 'Pasang aplikasi Bookworm biar dapat notifikasi pas pesananmu siap. Nggak perlu download.',
  'A notification when it’s confirmed and ready for pick-up.': 'Dapat notifikasi pas pesananmu dikonfirmasi dan siap diambil.',
  'We’ll send a notification when this order changes.': 'Kami kabarin lewat notifikasi kalau ada update soal pesanan ini.',
  'To get updates on this order, allow notifications for this site in your settings.': 'Biar dapat kabar pesanan ini, izinkan notifikasi buat situs ini di pengaturan HP-mu.',
  'Turn on': 'Nyalakan', 'Turn off': 'Matikan',
  'Couldn’t turn on updates. Please try again.': 'Notifikasinya gagal dinyalain. Coba lagi ya.',
  'Couldn’t turn off updates. Please try again.': 'Notifikasinya gagal dimatiin. Coba lagi ya.',
  // (button names in quotes are the phone's own words: in Indonesian they're the ones an Indonesian-language phone shows)
  'Tap the Share button': 'Ketuk tombol Bagikan',
  '. If you don’t see it, tap ••• next to the address bar first.': '. Kalau nggak ada, ketuk ••• di sebelah kolom alamat dulu.',
  'Tap “Add to Home Screen”. If it isn’t there, tap “View More”.': 'Ketuk “Tambah ke Layar Utama”. Kalau nggak ada, ketuk “Lihat Lainnya”.',
  'Tap “Add”.': 'Ketuk “Tambah”.',
  'Tap your browser’s menu (the three dots ⋮).': 'Ketuk menu browser-mu (titik tiga ⋮).',
  'Tap “Install”, “Add to Home screen” or “Install and create shortcut”.': 'Ketuk “Instal”, “Tambahkan ke Layar utama”, atau “Instal dan buat pintasan”.',
  'In the menu bar, click File, then “Add to Dock”.': 'Di bilah menu, klik File, lalu “Tambahkan ke Dock”.',
  'Click the install icon at the right end of the address bar.': 'Klik ikon instal di ujung kanan kolom alamat.',
  'No icon? Open the browser menu (⋮ or •••) and look for “Install” or “Apps”.': 'Nggak ada ikonnya? Buka menu browser (⋮ atau •••), terus cari “Instal” atau “Aplikasi”.',
  // "Something is coming" teaser (home page)
  'Something is': 'Ada yang', 'coming': 'bakal datang',
  'We can’t say what it is yet. Follow us so you’re the first to know.': 'Belum bisa kami spill sekarang. Follow kami biar kamu yang pertama tahu.',
  'Follow us on Instagram': 'Follow kami di Instagram',
  // shop
  'Your cart · Bookworm': 'Keranjang · Bookworm', 'Build a bundle · Bookworm': 'Buat paket · Bookworm',
  'Your order · Bookworm': 'Pesananmu · Bookworm', 'Bookmark · Bookworm': 'Pembatas buku · Bookworm',
  'Shop · Bookworm': 'Toko · Bookworm', 'Search · Bookworm': 'Cari · Bookworm', 'Bundles · Bookworm': 'Paket · Bookworm',
  'Magnetic bookmarks · Bookworm': 'Pembatas buku magnetik · Bookworm', 'Clip-on bookmarks · Bookworm': 'Pembatas buku clip-on · Bookworm',
  'Tap a design for a close-up and the details.': 'Ketuk desainnya buat lihat lebih dekat dan detailnya.',
  'Choose every design yourself.': 'Pilih sendiri semua desainnya.', 'Add as many bundles as you like.': 'Tambah paket sebanyak yang kamu mau.',
  'All': 'Semua', 'save': 'hemat', 'Categories': 'Kategori',
  'Pick the designs, pay less.': 'Pilih desainnya, bayarnya lebih murah.',
  'Want just one? Singles are always available at the regular price.': 'Mau satu aja? Bisa beli satuan pakai harga normal.',
  'Buying two?': 'Beli dua?', 'See bundles': 'Lihat paket',
  'Search by book, author or number': 'Cari judul, penulis, atau nomor',
  'Nothing matches': 'Nggak ada yang cocok sama', 'No luck.': 'Belum ketemu.',
  'Try another title or author, or ask us for a custom one.': 'Coba judul atau penulis lain, atau pesan yang custom aja.',
  'Clear search': 'Hapus pencarian', 'Suggestions': 'Saran', 'No matches yet. Try a title or author.': 'Belum ada yang cocok. Coba judul atau penulis.', 'Make it custom': 'Pesan custom',
  'We couldn’t load the shop. Check your connection and refresh.': 'Tokonya nggak kebuka. Cek koneksimu terus refresh ya.',
  // product
  'We couldn’t load this bookmark. Check your connection and refresh.': 'Pembatas buku ini nggak kebuka. Cek koneksimu terus refresh ya.',
  'That bookmark has wandered off the shelf.': 'Pembatas buku itu udah kabur dari rak.',
  'Standing up': 'Berdiri', 'Side one': 'Sisi satu', 'Side two': 'Sisi dua', 'Both sides': 'Kedua sisi',
  'Open close-up': 'Lihat lebih dekat', 'your idea here': 'idemu di sini', 'Tap to zoom': 'Ketuk buat zoom',
  'Size': 'Ukuran', 'Design': 'Desain', 'Your design': 'Desainmu', 'you': 'kamu',
  'Design it for me': 'Desainin buat aku', 'Describe it and we’ll design it.': 'Ceritain idemu, biar kami yang desain.',
  'Tell us your idea and we’ll design it.': 'Ceritain idemu, biar kami yang desain.',
  'Upload it and place it on the bookmark. No design fee.': 'Upload, terus atur posisinya di pembatas. Nggak ada biaya desain.',
  'How detailed is it?': 'Sedetail apa desainnya?', 'How detailed?': 'Sedetail apa?', 'Pick one': 'Pilih satu',
  'Simple': 'Simpel', 'Medium': 'Sedang', 'Detailed': 'Detail', 'design': 'desain', 'design fee': 'biaya desain', 'design fee from': 'biaya desain mulai',
  'One object or just text, on a plain background.': 'Satu objek atau tulisan aja, latarnya polos.',
  '2–4 objects, with a plain or single-colour background.': '2–4 objek, latarnya polos atau satu warna aja.',
  'A full scene: lots of objects plus a background, like buildings, sky or a room.': 'Satu adegan lengkap: banyak objek plus latar, kayak gedung, langit, atau ruangan.',
  'One price covers both sides.': 'Satu harga udah buat dua sisi.',
  'Pick the level of your most detailed side.': 'Pilih level sesuai sisi yang paling detail.',
  'Not sure? Pick the closest one. If it’s a different level, we’ll message you on WhatsApp before we start.': 'Bingung? Pilih yang paling mirip aja. Kalau ternyata beda level, kami chat kamu di WhatsApp dulu sebelum mulai bikin.',
  'Pick how detailed your design is.': 'Pilih dulu sedetail apa desainnya.',
  'Pick how detailed each custom design is. Please check your cart.': 'Pilih dulu sedetail apa tiap desain custom-mu. Cek keranjangmu ya.',
  'e.g. Front: Heathcliff on the moors. Back: ‘whatever our souls are made of’': 'Misalnya, depan: Heathcliff di padang rumput. Belakang: ‘whatever our souls are made of’',
  'I have my design': 'Aku udah punya desain', 'Upload it and we’ll print it as is.': 'Upload aja, kami cetak apa adanya.', 'Upload it and place it on the bookmark.': 'Upload, terus atur posisinya di pembatas buku.',
  'Choose file': 'Pilih file', 'PNG, JPG or PDF · max 15 MB': 'PNG, JPG atau PDF · maks 15 MB',
  'Describe your design': 'Ceritain desainmu', '(character, quote, book, colours)': '(karakter, kutipan, buku, warna)',
  'Anything to add?': 'Ada tambahan?', '(optional · size, which side, colours)': '(opsional · ukuran, sisi mana, warna)',
  'e.g. Heathcliff on the moors with ‘whatever our souls are made of’': 'Misalnya: Heathcliff di padang rumput sama tulisan ‘whatever our souls are made of’',
  'e.g. Front only, keep the white border': 'Misalnya: depan aja, border putihnya jangan diilangin',
  'Tell us a little about the design first.': 'Ceritain dikit soal desainnya dulu ya.',
  'We’ll confirm the sketch with you on WhatsApp.': 'Nanti sketsanya kami kirim dulu lewat WhatsApp.',
  'We’ll check the file and message you on WhatsApp if anything needs fixing.': 'Filenya kami cek dulu, nanti kami kabarin lewat WhatsApp kalau ada yang perlu dibenerin.',
  'Orders closed': 'Lagi tutup', 'Bundle it': 'Jadikan paket',
  'How it works': 'Cara kerjanya', 'Pre-order & pick-up': 'Pre-order & ambil', 'Payment': 'Pembayaran',
  'Pay by QRIS or bank transfer and upload your proof.': 'Bayar lewat QRIS atau transfer bank, terus upload buktinya.',
  'Choose your design file first.': 'Pilih file desainmu dulu.',
  'That file is too big (max 15 MB).': 'Filenya kegedean (maks 15 MB).',
  'Please use a PNG, JPG or PDF file.': 'Pakai file PNG, JPG, atau PDF ya.',
  'Your browser couldn’t keep this file. Try another browser, or send it to us on WhatsApp after ordering.': 'Browser-mu nggak bisa nyimpen file ini. Coba browser lain, atau kirim ke kami lewat WhatsApp habis pesan.',
  'Your browser couldn’t keep this file. Send it to us on WhatsApp after ordering.': 'Browser-mu nggak bisa nyimpen file ini. Kirim ke kami lewat WhatsApp habis pesan ya.',
  // cart
  'We couldn’t load your cart. Check your connection and refresh.': 'Keranjangnya nggak kebuka. Cek koneksimu terus refresh ya.',
  'Your cart is empty.': 'Keranjangmu masih kosong.', 'Feed it a bookmark or two.': 'Kasih makan satu-dua pembatas buku.',
  'Browse bookmarks': 'Lihat pembatas buku', 'Tip:': 'Tips:', 'Build it': 'Buat paketnya', '← Keep shopping': '← Lanjut belanja',
  'Summary': 'Ringkasan', 'Regular price': 'Harga normal', 'Bundle savings': 'Hemat paket',
  'Fix the item marked in red before checking out.': 'Benerin dulu item yang ditandai merah sebelum checkout ya.',
  'Orders are closed right now.': 'Pesanan lagi ditutup.',
  'Pre-order is closed. Thanks for stopping by!': 'Pre-order udah tutup. Makasih udah mampir!', 'Follow': 'Follow',
  'for the next drop.': 'biar tahu drop berikutnya.', 'Pre-order closed · next drop soon': 'Pre-order tutup · drop berikutnya bentar lagi',
  'Show this at pick-up': 'Tunjukin ini pas ambil', 'Show this when we meet': 'Tunjukin ini pas ketemu',
  '🎟️ Show this at pick-up': '🎟️ Tunjukin ini pas ambil', '🎟️ Show this when we meet': '🎟️ Tunjukin ini pas ketemu', 'Your order code': 'Kode pesananmu',
  'Show this screen to us when you collect your order.': 'Tunjukin layar ini ke kami pas ambil pesanan.',
  'Pay at pick-up': 'Bayar pas ambil', 'Pay when we meet': 'Bayar pas ketemu','Paid ✓': 'Lunas ✓',
  'Waiting for payment check': 'Bukti bayar lagi dicek',
  'Pay by QRIS or transfer.': 'Bayar lewat QRIS atau transfer.',
  'Unavailable item': 'Item nggak tersedia', 'Unavailable bundle': 'Paket nggak tersedia', 'Remove': 'Hapus',
  'Remove design file': 'Hapus file desain', 'Anything to add? (optional)': 'Ada tambahan? (opsional)',
  'Describe your custom design': 'Ceritain desain custom-mu', 'Anything to add about your design': 'Tambahan soal desainmu',
  'Replace design file': 'Ganti file desain', 'Or upload your own design': 'Atau upload desainmu sendiri',
  // placing your own design on the bookmark
  'Any shape works. A tall, sharp picture prints best. After you choose it, you can place it on the bookmark.': 'Bentuk apa aja bisa. Gambar yang tinggi dan tajam hasil cetaknya paling bagus. Habis dipilih, kamu bisa atur posisinya di pembatas buku.',
  'Place it on the bookmark': 'Atur di pembatas buku', 'Placed on the bookmark': 'Sudah diatur di pembatas buku', '✓ Placed on the bookmark': '✓ Sudah diatur di pembatas buku',
  'Any shape works. You can place it on the bookmark next.': 'Bentuk apa aja bisa. Habis ini kamu bisa atur posisinya.',
  'Magnetic bookmarks have a front and a back, each 3 cm wide and 6 cm tall. Anything outside the line gets cut off.': 'Pembatas buku magnet punya sisi depan dan belakang, masing-masing lebar 3 cm, tinggi 6 cm. Yang di luar garis bakal kepotong.',
  'The back uses the same picture as the front, unless you choose a different one.': 'Sisi belakang pakai gambar yang sama kayak depan, kecuali kamu pilih gambar lain.',
  'The back has its own picture.': 'Sisi belakang pakai gambarnya sendiri.',
  'Front': 'Depan', 'Back': 'Belakang', 'Side': 'Sisi', 'Same picture': 'Gambar yang sama', 'Different picture': 'Gambar lain', 'Change picture': 'Ganti gambar',
  'This file can’t be shown here. Use a PNG or JPG for the back, or send it to us on WhatsApp.': 'File ini nggak bisa ditampilin di sini. Pakai PNG atau JPG buat sisi belakang, atau kirim lewat WhatsApp aja.',
  'Not placed yet': 'Belum diatur', 'Change placement': 'Ubah posisi', 'Change': 'Ubah',
  'We’ll print this file as it is. Tell us below if anything needs moving.': 'File ini kami cetak apa adanya. Tulis di bawah kalau ada yang perlu digeser.',
  'This is the front of the magnetic bookmark. Anything outside the line gets cut off.': 'Ini sisi depan pembatas buku magnet. Yang di luar garis bakal kepotong.',
  'Clip-ons are cut around the shape of your picture, so the size depends on how you place it. Up to 12 cm tall and 5.5 cm wide.': 'Clip-on dipotong ngikutin bentuk gambarmu, jadi ukurannya tergantung gimana kamu naruhnya. Maksimal tinggi 12 cm, lebar 5,5 cm.',
  '12 × 3 cm open, 6 × 3 cm folded': '12 × 3 cm dibuka, 6 × 3 cm dilipat',
  'Up to 12 × 5.5 cm, cut around your picture': 'Maks. 12 × 5,5 cm, dipotong ngikutin gambarmu',
  'Move your picture onto the bookmark.': 'Geser gambarmu ke dalam pembatas.',
  'A line around the edge, like on our other bookmarks. We match its colour to your design.': 'Garis di pinggir, kayak di pembatas buku kami yang lain. Warnanya kami sesuaiin sama desainmu.',
  'Border': 'Border', 'No border': 'Tanpa border', 'Thin line': 'Garis tipis', 'Double line': 'Garis dobel',
  'Same border on the front and back. We match its colour to your picture.': 'Border-nya sama buat depan dan belakang. Warnanya kami sesuaiin sama gambarmu.',
  'Round pictures come out smaller, since we cut around them. For the full 12 cm, use a tall picture or one with a background.': 'Gambar bulat jadinya lebih kecil, soalnya kami potong ngikutin bentuknya. Mau full 12 cm? Pakai gambar yang tinggi atau yang ada latarnya.',
  'Drag to move. Pinch or use the slider to resize.': 'Geser buat mindahin. Cubit atau pakai slider buat ubah ukuran.',
  'Turn': 'Putar', 'Fit inside': 'Muat semua', 'Fill': 'Penuhi', 'Centre': 'Tengahkan', 'Save': 'Simpan', 'Saving…': 'Nyimpen…', 'Cancel': 'Batal',
  'This picture is quite small for this size, so it may print a little blurry. A bigger file will look sharper.': 'Gambarnya agak kecil buat ukuran ini, jadi hasil cetaknya bisa agak buram. File yang lebih gede bakal lebih tajam.',
  'Anything we should know?': 'Ada yang perlu kami tahu?', 'Anything we should know? (optional)': 'Ada yang perlu kami tahu? (opsional)', 'Anything we should know about your design': 'Ada yang perlu kami tahu soal desainmu',
  'e.g. Leave out the text at the bottom, don’t crop the corners': 'Misalnya: tulisan di bawahnya diilangin, sudutnya jangan dipotong', '(optional)': '(opsional)',
  'e.g. Keep the bottom corner as it is, keep the white border': 'Misalnya: sudut bawahnya biarin kayak gini, border putihnya jangan diilangin',
  'Your design on the bookmark. Drag to move it, pinch to resize.': 'Desainmu di pembatas buku. Geser buat mindahin, cubit buat ubah ukuran.',
  'Which bookmark': 'Pembatas buku yang mana', 'Have a finished design? Upload it here.': 'Udah punya desain jadi? Upload di sini.',
  'Not uploaded yet. Choose the file again when you’re ready.': 'Belum ke-upload. Pilih filenya lagi kalau udah siap.',
  'Change design': 'Ganti desain', 'missing': 'kosong', 'Number of bundles': 'Jumlah paket',
  'Remove last bundle': 'Hapus paket terakhir', 'Add another bundle': 'Tambah paket lagi', 'Edit designs': 'Ubah desain',
  'This design is no longer available.': 'Desain ini udah nggak ada.', 'Sold out, please remove it.': 'Habis, hapus dulu ya.',
  'Describe your custom design or upload it.': 'Ceritain desain custom-mu atau upload filenya.',
  'This bundle is no longer available.': 'Paket ini udah nggak ada.', 'Pick a design for every slot.': 'Pilih desain buat tiap slot.',
  // bundle builder
  'We couldn’t load bundles. Check your connection and refresh.': 'Paketnya nggak kebuka. Cek koneksimu terus refresh ya.',
  'That bundle isn’t available right now.': 'Paket itu lagi nggak tersedia.',
  'How many bundles?': 'Berapa paket?', 'Each bundle gets its own designs. Tap a slot to choose.': 'Tiap paket desainnya bisa beda-beda. Ketuk slot buat milih.',
  'Choose design': 'Pilih desain', 'Breadcrumb': 'Navigasi', 'Review & save': 'Cek & simpan', 'Review & add': 'Cek & tambahin',
  'Save bundle': 'Simpan paket', 'Keep editing': 'Lanjut edit',
  // checkout
  'We couldn’t load checkout. Check your connection and refresh.': 'Checkout nggak kebuka. Cek koneksimu terus refresh ya.',
  '← Cart': '← Keranjang', 'Your details': 'Data kamu', 'Full name': 'Nama lengkap', 'Please enter your name.': 'Isi namamu dulu ya.',
  'WhatsApp number': 'Nomor WhatsApp', '(we’ll confirm here)': '(kami konfirmasi lewat sini)',
  'Please enter a valid WhatsApp number.': 'Nomor WhatsApp-nya kayaknya salah. Cek lagi ya.', '(optional)': '(opsional)', '@yourhandle': '@usernamemu',
  'Pick-up or delivery': 'Ambil atau diantar', 'We’ll arrange the time with you on WhatsApp.': 'Waktunya kita atur bareng lewat WhatsApp.',
  'Delivery address': 'Alamat antar', 'Please enter your delivery address.': 'Isi alamat antarnya dulu ya.',
  'Where on campus should we bring it?': 'Mau diantar ke mana di kampus?', 'Faculty / area': 'Fakultas / area',
  'Please tell us the faculty or area.': 'Isi fakultas atau areanya, ya.', 'Building, floor / room': 'Gedung, lantai / ruang',
  'Landmark / where to meet': 'Patokan / titik ketemu', 'e.g. FIB': 'mis. FIB', 'e.g. Gedung A, 2nd floor': 'mis. Gedung A, lantai 2',
  'e.g. in front of the canteen': 'mis. depan kantin',
  'Once your payment’s in, we’ll start working on your order.': 'Begitu pembayaranmu masuk, pesananmu langsung kami kerjain.',
  'Amount to pay': 'Yang harus dibayar', 'We’ll send the payment details on WhatsApp right after you order.': 'Detail pembayaran kami kirim lewat WhatsApp habis kamu pesan.',
  'Proof of payment': 'Bukti pembayaran', '(you can also upload it later)': '(bisa di-upload nanti juga)', 'Don’t forget to upload your proof of payment.': 'Jangan lupa upload bukti bayarmu ya.', 'Choose photo': 'Pilih foto',
  'No file yet': 'Belum ada file',
  'Notes': 'Catatan', 'Anything we should know?': 'Ada yang perlu kami tahu?',
  'Your order': 'Pesananmu', 'Review order': 'Cek pesanan', 'Review your order': 'Cek pesananmu', 'Name': 'Nama', 'Collect': 'Pengambilan',
  'Cash on pick-up / delivery': 'Cash pas ambil / diantar', 'proof attached': 'bukti terlampir', 'proof later': 'bukti menyusul',
  'Place order': 'Buat pesanan', 'Edit': 'Ubah', 'Placing order…': 'Lagi diproses…', 'Uploading your design…': 'Upload desainmu…',
  'Uploading proof…': 'Upload bukti…', 'Uploading…': 'Upload…',
  // order page
  'Orders placed on this device.': 'Pesanan dari HP/laptop ini.', 'No orders on this device yet.': 'Belum ada pesanan di HP/laptop ini.',
  'Use the link from your order page or WhatsApp.': 'Pakai link dari halaman pesanan atau WhatsApp.',
  'Start shopping': 'Mulai belanja', 'My orders': 'Pesananku',
  'Your order is in. Save the link to come back to this page.': 'Pesananmu udah masuk! Simpan link-nya biar bisa balik ke halaman ini.',
  'Here’s where things stand.': 'Ini kabar terbarunya.',
  'This order was cancelled. Message us if that’s a surprise.': 'Pesanan ini dibatalin. Chat kami kalau kamu nggak ngerasa batalin.',
  'Order progress': 'Progres pesanan', 'Received': 'Diterima', 'Confirmed': 'Dikonfirmasi', 'Making': 'Dibikin', 'Done': 'Selesai',
  'Your order is saved, but the payment proof didn’t upload. Please try again below.': 'Pesananmu udah kesimpan, tapi bukti bayarnya gagal ke-upload. Coba lagi di bawah ya.',
  'Your order is saved, but your design file didn’t upload. Please add it again below.': 'Pesananmu udah kesimpan, tapi file desainmu gagal ke-upload. Upload lagi di bawah ya.',
  'Pay on pick-up': 'Bayar pas ambil', 'Waiting for payment': 'Nunggu pembayaran', 'Proof received, checking': 'Bukti udah masuk, lagi dicek',
  'Paid': 'Lunas', 'Proof not accepted, please re-upload': 'Buktinya belum bisa diterima, upload ulang ya', 'Refunded': 'Udah di-refund',
  'We’ll send payment details on WhatsApp.': 'Detail pembayaran kami kirim lewat WhatsApp.',
  'Upload proof of payment': 'Upload bukti bayar', 'Screenshot of the transfer is perfect.': 'Screenshot transfer aja udah cukup.',
  'Items': 'Item', 'Your design files': 'File desainmu', '✓ Received': '✓ Diterima',
  'Have a finished design? Upload it here and we’ll print it as is.': 'Udah punya desain jadi? Upload di sini, kami cetak apa adanya.',
  'Add another file': 'Tambah file lain', 'Upload design': 'Upload desain', 'Delivery to:': 'Diantar ke:',
  'Send to Bookworm on WhatsApp': 'Kirim ke Bookworm lewat WhatsApp', 'Copy order link': 'Salin link pesanan', 'Download ticket': 'Download tiket',
  'Back to shop': 'Balik ke toko', 'Link copied ✓': 'Link tersalin ✓',
  // invite a friend (order page)
  '🎲 Invite a friend, get a dice roll': '🎲 Ajak teman, dapat lemparan dadu',
  'Send your link to a friend. When they order through it and pay, you get an extra dice roll on your board.':
    'Kirim link-mu ke teman. Kalau mereka pesan lewat link ini dan udah bayar, kamu dapat satu lemparan dadu tambahan.',
  'One roll for each friend.': 'Satu lemparan buat tiap teman.',
  'Invite a friend for an extra roll →': 'Ajak teman, dapat lemparan tambahan →',
  'Share on WhatsApp': 'Bagikan di WhatsApp', 'Send to a friend': 'Kirim ke teman', 'Copy link': 'Salin link', 'Share': 'Bagikan', 'Copy invite link': 'Salin link undangan',
  // Bookworm board (game)
  'Bookworm board · Bookworm': 'Papan Bookworm · Bookworm', 'Open the board from your order page.': 'Buka papannya dari halaman pesananmu.',
  '← Your order': '← Pesananmu', 'One roll for every bookmark you order.': 'Satu lemparan buat tiap pembatas buku yang kamu pesan.',
  'Reach square 30 for a free bookmark.': 'Sampai kotak 30, dapat pembatas buku gratis.',
  // Games banner on the homepage
  'New game': 'Game baru', 'Play the full game →': 'Main game lengkapnya →', 'tap me!': 'tap aku!',
  'FREE': 'GRATIS', 'bookmark!': 'pembatas!',
  'More games are hatching': 'Game lain lagi otw',
  'Follow us so you don’t miss the next one.': 'Follow kami biar nggak ketinggalan game berikutnya.',
  'Start': 'Mulai', 'Free bookmark': 'Pembatas gratis', 'Roll the dice': 'Lempar dadu', 'How to play': 'Cara main',
  'Every bookmark you order gives you one roll.': 'Tiap pembatas buku yang kamu pesan = satu lemparan.',
  'Yellow ladder: climb up!': 'Tangga kuning: naik!', 'Mean Green moves after every roll, always lurking somewhere ahead. Land on his square and he chases you back 8 squares!': 'Mean Green pindah tiap kamu lempar dadu, selalu ngintai di depanmu. Kalau kamu mendarat di kotaknya, dia ngejar kamu mundur 8 kotak!',
  'Your orders': 'Pesananmu', 'Track it →': 'Lacak →',
  'Select all': 'Pilih semua', 'Include in this order': 'Masukkan ke pesanan ini',
  'Untick what you want to buy later. It stays in your cart.': 'Hapus centang buat yang mau dibeli nanti. Barangnya tetap di keranjang kok.',
  'Tick at least one item to check out.': 'Centang minimal satu barang buat checkout.',
  'Only the ticked items are ordered. The rest stay in your cart for later.': 'Cuma barang yang dicentang yang dipesan. Sisanya tetap di keranjang buat nanti.',
  'Rolling…': 'Lagi ngelempar…', 'Turn sound off': 'Matikan suara', 'Turn sound on': 'Nyalakan suara',
  'Something green is lurking around…': 'Ada yang hijau-hijau keliaran di sekitar sini…',
  'Reach square 30 without getting caught to win a free bookmark.': 'Sampai kotak 30 tanpa ketangkap, menang pembatas buku gratis.',
  'Play for fun: no prizes, roll as much as you like.': 'Main santai: tanpa hadiah, lempar sepuasnya.',
  // The Mean Green story (fun board chapters, comic, hide and seek)
  'Chapter 1': 'Bab 1', 'Chapter 2': 'Bab 2', 'Chapter 3': 'Bab 3', 'The climb': 'Pendakian', 'Hide and seek': 'Petak umpet',
  '🔒 Win the climb': '🔒 Menangin pendakian', 'Coming soon': 'Bentar lagi', 'Chapter 2: Hide and seek →': 'Bab 2: Petak umpet →',
  'Reach square 30 to find out what Mean Green does next…': 'Sampai kotak 30 buat tahu Mean Green bakal ngapain…',
  'Meanwhile, at square 30…': 'Sementara itu, di kotak 30…', 'Square 30. Finally.': 'Kotak 30. Akhirnya.', 'Made it…': 'Berhasil…',
  'But something was waiting at the top.': 'Tapi ada sesuatu yang menunggu di atas.', 'Climbing away from me? Cute.': 'Mau kabur dariku manjat-manjat? Lucu.',
  'What do you say?': 'Kamu jawab apa?', 'Catch me if you can!': 'Tangkap aku kalau bisa!',
  'Please… I just want to read my book.': 'Tolong… aku cuma mau baca bukuku.', '…Who even are you?': '…Kamu siapa sih?',
  'Oh, I WILL. And I’m counting FAST.': 'Oh, PASTI. Dan aku ngitungnya CEPET.',
  '…Fine. I’ll count slowly. You get a head start.': '…Ya udah. Aku ngitung pelan. Kamu start duluan.',
  'They call me Mean Green. I eat bookworms who never finish their books.': 'Namaku Mean Green. Aku makan kutu buku yang nggak pernah namatin bukunya.',
  'Hide and seek. Tonight. In the library.': 'Petak umpet. Malam ini. Di perpustakaan.', 'If I find you… CHOMP.': 'Kalau aku nemuin kamu… NYAM.',
  // the comic (Chapter 1): casual, like people talk
  'I WILL find you.': 'Kucari kau nanti!', 'Womp womp.': 'Womp womp.',
  'Come on, let me read it. It’s just 67 pages.': 'Ayolah, pinjem bentar. Cuma 67 halaman kok.',
  'No—': 'Gak—',
  'This hill was promised to me 3,000 years ago. The book too.': 'Bukit ini udah dijanjiin buat aku 3.000 tahun lalu. Bukunya juga.',
  'Source?': 'Sumber?', 'My source is the voices in the hill.': 'Sumberku adalah suara-suara di dalam bukit.',
  'Can I borrow it? I’ll give it back in 3,000 years.': 'Boleh pinjam? Nanti kukembalikan 3.000 tahun lagi.', '…Deal. Wait. Where are you going?': '…Oke. Eh. Mau ke mana kamu?',
  '…Maybe. Come back and we’ll talk about it.': '…Mungkin. Balik sini, kita omongin.',
  'The pink worm grabbed the book and ran.': 'Si cacing pink nyamber bukunya terus kabur.',
  'Square 30. The air is thin up here.': 'Kotak 30. Di atas sini udaranya tipis.', 'Oh. A book. On a hill. Normal.': 'Lho. Ada buku. Di atas bukit. Wajar sih.',
  'Something had been living in the hill. For years.': 'Ternyata ada yang tinggal di dalam bukit. Udah bertahun-tahun.',
  'I have been inside this hill for 400 years. That book is mine.': 'Aku udah 400 tahun di dalam bukit ini. Buku itu punyaku.',
  'Say something.': 'Jawab sesuatu.',
  'No. It’s mine now. I licked it.': 'Nggak. Sekarang punyaku. Udah kujilat.', 'You LICKED it?! Run. I’m counting FAST.': 'Kamu JILAT?! Lari sana. Aku ngitung CEPET.',
  'Could I just finish this chapter? It’s a really good chapter.': 'Boleh aku selesaiin bab ini dulu? Babnya bagus banget.', '…Fine. I respect literature. I’ll count slowly.': '…Ya udah. Aku menghargai sastra. Aku ngitung pelan.',
  '…Are you my dad?': '…Kamu ayahku?', 'No. I’m Mean Green. I eat bookworms who don’t finish their books.': 'Bukan. Aku Mean Green. Aku makan kutu buku yang nggak namatin bukunya.',
  'Square 30. 29 squares of climbing. Zero legs.': 'Kotak 30. 29 kotak dipanjat. Tanpa kaki.',
  'A BOOK. Just lying here. Unsupervised.': 'BUKU. Tergeletak gitu aja. Nggak ada yang jaga.',
  'Plot twist: the hill had a landlord.': 'Plot twist: bukit ini ada pemiliknya.',
  'Oh look. A snack that brought its own reading material.': 'Wah. Camilan yang bawa bacaan sendiri.',
  'Quick, say something!': 'Cepat, jawab sesuatu!',
  'Finders keepers, noodle!': 'Siapa cepat dia dapat, mi goreng!', 'NOODLE?! That’s it. I’m counting FAST.': 'MI GORENG?! Oke. Aku ngitung CEPET.',
  'Can I at least finish the chapter? Please?': 'Boleh selesaiin bab ini dulu? Pliss?', '…Ugh, fine. Finish your chapter. I’ll count slowly.': '…Ish, ya udah. Selesaiin babmu. Aku ngitung pelan.',
  'Sorry… who are you? A cucumber?': 'Maaf… kamu siapa? Timun?', 'A CUCUMBER?! I’m Mean Green. I eat bookworms who don’t finish their books.': 'TIMUN?! Aku Mean Green. Aku makan kutu buku yang nggak namatin bukunya.',
  'To be continued… Run, little worm. Chapter 2 is coming soon.': 'Bersambung… Lari, cacing kecil. Bab 2 bentar lagi.',
  'Square 30. The top of the hill.': 'Kotak 30. Puncak bukit.', 'A whole book… all mine!': 'Satu buku utuh… punyaku semua!',
  'Climbing away from me? Cute. That book is MINE.': 'Mau kabur dariku manjat-manjat? Lucu. Buku itu PUNYAKU.',
  'Hide and seek. Tonight. In the library. Winner keeps the book.': 'Petak umpet. Malam ini. Di perpustakaan. Pemenangnya dapat buku itu.',
  'To be continued… Chapter 2 is coming soon.': 'Bersambung… Bab 2 bentar lagi.', 'Follow @bookwormera_': 'Follow @bookwormera_',
  'The Bookworm comic is out!': 'Komik Bookworm udah keluar!', 'Bookworm comic is out!': 'Komik Bookworm udah keluar!', 'See what happened': 'Lihat ceritanya',
  'New': 'Baru', 'Close this update': 'Tutup kabar ini',
  'Next chapter →': 'Bab berikutnya →', '↻ Replay': '↻ Putar ulang', 'Read the comic again': 'Baca komiknya lagi', 'Win at least once to unlock the comic.': 'Menang minimal sekali buat buka komiknya.',
  'Win at least once to unlock the comic': 'Menang minimal sekali buat buka komiknya', 'Comic locked: win at least once to unlock it': 'Komik masih terkunci: menang minimal sekali buat bukanya', 'Bookworm comic': 'Komik Bookworm', 'Turn the page': 'Balik halaman',
  'He’s still looking. Follow us so you don’t miss it.': 'Dia masih nyariin. Follow kami biar gak ketinggalan.',
  'Chapter 2 is open.': 'Bab 2 terbuka.', 'Accept the challenge →': 'Terima tantangannya →', 'Maybe later': 'Nanti aja',
  'Hide and seek · Bookworm': 'Petak umpet · Bookworm',
  'Mean Green is counting. Pick a hiding spot before he opens his eyes.': 'Mean Green lagi ngitung. Pilih tempat sembunyi sebelum dia buka mata.',
  'He checks 4 of the 6 spots…': 'Dia ngecek 4 dari 6 tempat…',
  'Behind the bookshelf': 'Di balik rak buku', 'Inside the giant book': 'Di dalam buku raksasa', 'Under the reading lamp': 'Di bawah lampu baca',
  'In the tote bag': 'Di dalam tote bag', 'Behind the curtain': 'Di balik tirai', 'In the teacup': 'Di dalam cangkir teh',
  'Stacks': 'Rak koleksi', 'Reading room': 'Ruang baca', 'Kids’ corner': 'Pojok anak', 'Café': 'Kafe', 'Front desk': 'Meja depan', 'Lobby': 'Lobi',
  'FOUND YOU!': 'KETEMU!', 'I’m ready. Start counting!': 'Aku siap. Mulai hitung!', 'Hide again': 'Sembunyi lagi', 'Play again': 'Main lagi',
  '“This isn’t over, pink one.”': '“Ini belum selesai, si pink.”',
  'Chapter 3 is coming soon. Follow us so you don’t miss it.': 'Bab 3 bentar lagi. Follow kami biar nggak ketinggalan.',
  'Chapter 2 is locked': 'Bab 2 masih terkunci', 'Go to Chapter 1': 'Ke Bab 1',
  'Reach square 30 on the fun board first. Something is waiting for you up there…': 'Sampai kotak 30 di papan santai dulu. Ada yang nungguin kamu di atas sana…',
  'Prize board': 'Papan hadiah', 'Play for fun': 'Main santai', 'Finish': 'Finis', 'Unlimited rolls': 'Lemparan tanpa batas',
  'Want a real prize?': 'Mau hadiah beneran?', 'Go to my prize board': 'Ke papan hadiahku',
  'Every bookmark you order gives you one roll on the prize board. Reach square 30 there for a free bookmark.': 'Tiap pembatas buku yang kamu pesan = satu lemparan di papan hadiah. Sampai kotak 30 di sana, dapat pembatas buku gratis.',
  'Roll as much as you like. This board is just for fun, so there are no prizes.': 'Lempar sepuasnya. Ini papan main santai, jadi nggak ada hadiahnya.',
  'Want a prize? Every bookmark you order gives you one roll on the prize board.': 'Mau hadiah? Tiap pembatas buku yang kamu pesan = satu lemparan di papan hadiah.',
  'Want to practise? “Play for fun” has unlimited rolls, but no prizes.': 'Mau latihan? Di “Main santai” lemparannya nggak terbatas, tapi nggak ada hadiah.',
  'Reach square 30 to win a free bookmark code.': 'Sampai kotak 30 buat dapat kode pembatas buku gratis.',
  'The code works once your payment is confirmed.': 'Kodenya bisa dipakai setelah pembayaranmu dikonfirmasi.',
  'All orders from your WhatsApp number share this board.': 'Semua pesanan dari nomor WhatsApp-mu pakai papan yang sama.',
  'No rolls left': 'Lemparan habis', 'Your prizes': 'Hadiahmu', 'Free bookmark code': 'Kode pembatas buku gratis',
  'Unlocks once your payment is confirmed.': 'Kebuka setelah pembayaranmu dikonfirmasi.',
  'Ready! Show this code at pick-up for one free bookmark.': 'Siap! Tunjukin kode ini pas ambil pesanan, dapat satu pembatas buku gratis.',
  'Already used. Enjoy your bookmark!': 'Udah dipakai. Selamat menikmati pembatas bukunya!',
  'Cancelled, because an order behind it was cancelled.': 'Batal, soalnya pesanan yang terkait dibatalin.',
  'This order was cancelled, so it can’t roll dice.': 'Pesanan ini dibatalin, jadi nggak bisa lempar dadu.',
  'Order more bookmarks to get more rolls.': 'Pesan pembatas buku lagi biar dapat lemparan.',
  'Your free bookmark code is below.': 'Kode pembatas buku gratismu ada di bawah.', 'A new board starts from square 1.': 'Papan baru mulai dari kotak 1.',
  'Your Bookworm board': 'Papan Bookworm-mu', 'Play the Bookworm board. Reach square 30 for a free bookmark.': 'Main di papan Bookworm. Sampai kotak 30, dapat pembatas buku gratis.',
  'Your free bookmark code is ready.': 'Kode pembatas buku gratismu udah siap.', 'Play': 'Main', 'See board': 'Lihat papan',
  'No dice left. Every bookmark you order gives you another roll.': 'Dadunya habis. Tiap pembatas buku yang kamu pesan dapat satu lemparan lagi.',
  'The board game needs the live database.': 'Permainan papan butuh database yang aktif.',
  // design page "How it works" + cart dice line
  'Clips onto the edge of the page, so it won’t slip out.': 'Dijepit di pinggir halaman, jadi gak bakal jatuh.',
  'Clip it on your tote, tie, lanyard or notebook too.': 'Bisa dijepit juga di tote bag, dasi, lanyard, atau buku catatan.',
  'Folds over the page and the magnet holds it, so it stays put, even in your bag.': 'Dilipat di halaman dan ditahan magnet, jadi gak geser, bahkan di dalam tas.',
  'Sticks on your fridge or anything metal between reads.': 'Bisa ditempel di kulkas atau benda besi lain pas lagi nggak baca.',
  'Your own design, made to match your book.': 'Desainmu sendiri, dibuat cocok sama bukumu.',
  'Designed for the book, not a random bookmark that doesn’t match.': 'Didesain khusus buat bukunya, bukan pembatas buku random yang gak nyambung.',
  'One roll for every bookmark. Reach square 30 on the prize board to win a free bookmark.': 'Satu lemparan buat tiap pembatas buku. Sampai kotak 30 di papan hadiah, dapat pembatas buku gratis.',
  // errors from the server
  'Orders are closed right now. Follow @bookwormera_ for the next drop.': 'Pesanan lagi ditutup. Follow @bookwormera_ biar tahu drop berikutnya.',
  'Choose pick-up or delivery.': 'Pilih ambil sendiri atau diantar.', 'Choose how you’d like to pay.': 'Pilih cara bayarmu.',
  'One of your bundles is missing a design. Please check your cart.': 'Ada paket yang desainnya belum lengkap. Cek keranjangmu ya.',
  'Please describe every custom design.': 'Ceritain tiap desain custom-mu ya.',
  'Something in your cart just sold out. Please check your cart.': 'Ada item di keranjangmu yang barusan habis. Cek keranjangmu ya.',
  'Please check the quantities in your cart.': 'Cek lagi jumlah di keranjangmu ya.',
  'Too many orders from this number in the last hour. Message us on WhatsApp instead.': 'Kebanyakan pesanan dari nomor ini dalam sejam terakhir. Chat kami di WhatsApp aja ya.',
  'We couldn’t find that order. Check the link and try again.': 'Pesanannya nggak ketemu. Cek link-nya terus coba lagi.',
  'This order can’t take new design files any more. Send it to us on WhatsApp.': 'Pesanan ini udah nggak bisa nerima file desain baru. Kirim lewat WhatsApp aja ya.',
  'No connection. Check your internet and try again.': 'Nggak ada koneksi. Cek internetmu terus coba lagi.',
  'Something went wrong. Please try again, or message us on WhatsApp.': 'Ada yang error. Coba lagi, atau chat kami di WhatsApp.',
};

/* sentences with numbers or names in them */
const tw = s => tr1(s) ?? s;
const P = [
  [/^(Printed|Picture) size: about ([\d.]+) cm wide × ([\d.]+) cm tall$/, (m, t, w, h) => `${t === 'Printed' ? 'Ukuran cetak' : 'Ukuran gambar'}: sekitar lebar ${w.replace('.', ',')} cm × tinggi ${h.replace('.', ',')} cm`],
  [new RegExp(`^${RP} each$`), '$1 per pcs'],
  [new RegExp(`^Save ${RP}$`), 'Hemat $1'],
  [new RegExp(`^save ${RP}$`), 'hemat $1'],
  [new RegExp(`^added · ${RP}$`), 'masuk keranjang · $1'],
  [new RegExp(`^A bundle saves you up to ${RP}\\.$`), 'Paket bisa hemat sampai $1.'],
  [new RegExp(`^a (.+) bundle would save you ${RP} on two of these\\.$`), 'paket $1 bisa hemat $2 untuk dua di antaranya.'],
  [new RegExp(`^· you save ${RP} per bundle$`), '· kamu hemat $1 per paket'],
  [new RegExp(`^(Cash on pick-up / delivery|QRIS / bank transfer)\\. Total ${RP}\\.$`), (m, a, b) => `${a.startsWith('Cash') ? 'Cash pas ambil / diantar' : 'QRIS / transfer bank'}. Total ${b}.`],
  [/^(\d+) designs →$/, '$1 desain →'],
  [/^(\d+) designs( \+ custom)?$/, '$1 desain$2'],
  [/^(\d+) bookmarks? so far\.$/, '$1 pembatas buku sejauh ini.'],
  [/^(\d+) bookmarks? found$/, '$1 pembatas buku ditemukan'],
  [/^(\d+) bundles?$/, '$1 paket'],
  [/^(\d+) picks? left$/, '$1 pilihan lagi'],
  [/^Bundle (\d+)$/, 'Paket $1'],
  [/^Simple \+(\d+)k$/, 'Simpel +$1rb'], [/^Medium \+(\d+)k$/, 'Sedang +$1rb'], [/^Detailed \+(\d+)k$/, 'Detail +$1rb'],
  [/^Simple \+(Rp[\d.]+)$/, 'Simpel +$1'], [/^Medium \+(Rp[\d.]+)$/, 'Sedang +$1'], [/^Detailed \+(Rp[\d.]+)$/, 'Detail +$1'],
  [/^Same as bundle (\d+)$/, 'Sama dengan paket $1'],
  [/^Remove bundle (\d+)$/, 'Hapus paket $1'],
  [/^Image (\d+)$/, 'Gambar $1'],
  [/^(\d+) rolls? left$/, 'Sisa $1 lemparan'],
  [/^\+(\d+) dice rolls? on the prize board$/, '+$1 lemparan dadu di papan hadiah'],
  [/^This order = (\d+) dice rolls?$/, 'Pesanan ini = $1 lemparan dadu'],
  [/^You rolled a (\d)\.$/, 'Kamu dapat $1.'],
  [/^A ladder! Up to square (\d+)\.$/, 'Ada tangga! Naik ke kotak $1.'],
  [/^Oh no, the green worm! Down to square (\d+)\.$/, 'Yah, cacing hijau! Turun ke kotak $1.'],
  [/^You’re on square (\d+)\. Every bookmark you order adds a roll\.$/, 'Kamu di kotak $1. Tiap pembatas buku yang kamu pesan nambah satu lemparan.'],
  [/^You’re on square (\d+)\.$/, 'Kamu di kotak $1.'],
  [/^You reached (\d+)!$/, 'Kamu sampai di kotak $1!'],
  [/^Board: your worm is on square (\d+)$/, 'Papan: cacingmu di kotak $1'],
  [/^You have (\d+) dice rolls?!$/, 'Kamu punya $1 lemparan dadu!'],
  [/^(\d+) friends? joined: \+(\d+) rolls?$/, '$1 teman udah ikut: +$2 lemparan'],
  [/^(\d+) friends? ordered, waiting for payment$/, '$1 teman udah pesan, nunggu pembayaran'],
  [/^Uploading design (\d+) of (\d+)…$/, 'Upload desain $1 dari $2…'],
  [/^Review: (.+)$/, 'Cek: $1'],
  [/^(\d+) × (.+) bundle$/, '$1 × Paket $2'],
  [/^(.+) bundle · Bookworm$/, 'Paket $1 · Bookworm'],
  [/^(.+) · (Magnetic|Clip-on) bookmark · Bookworm$/, (m, a, c) => `${a} · Pembatas buku ${c === 'Magnetic' ? 'magnetik' : 'clip-on'} · Bookworm`],
  [/^(Magnetic|Clip-on) bookmark$/, (m, c) => `Pembatas buku ${c === 'Magnetic' ? 'magnetik' : 'clip-on'}`],
  [/^(.+) for bundle (\d+): (.+)$/, (m, a, n, b) => `${tw(a)} untuk paket ${n}: ${b === 'choose a design' ? 'pilih desain' : b.replace(/, tap to change$/, ', ketuk untuk ganti')}`],
  [/^Choose an? (.+) design$/, (m, c) => `Pilih desain ${c === 'magnetic' ? 'magnetik' : c}`],
  [/^Close-up of (.+)$/, 'Lihat dekat $1'],
  [/^See all results for “(.+)”$/, 'Lihat semua hasil untuk “$1”'],
  [/^(.+) \(sold out\)$/, '$1 (habis)'],
  [/^(.+) is sold out, edit this bundle\.$/, '$1 habis, ubah paket ini ya.'],
  [/^if you put it in a (.+) bundle\.$/, 'kalau dimasukkan ke paket $1.'],
  [/^(.+) bundle$/, 'Paket $1'],
  [/^Delivery: (.*)$/, 'Diantar: $1'],
  [/^For (.+)$/, 'Untuk $1'],
  [/^(@\S+) on Instagram$/, '$1 di Instagram'],
  // pre-order countdown: "Pre-order closes in 2 days 5 hours"
  [/^Pre-order closes in (.+)$/, (m, t) => 'Pre-order tutup dalam ' + t.replace(/(\d+) days?/, '$1 hari').replace(/(\d+) hours?/, '$1 jam').replace(/(\d+) minutes?/, '$1 menit')],
];

/* headings that mix normal and script lettering (matched on their inner HTML) */
const S = c => `<span class="script">${c}</span>`;
const H = {
  [`Your bookworm ${S('era')} starts here`]: `Era ${S('bookworm')} kamu mulai di sini`,
  [`Pick your ${S('format')}`]: `Pilih ${S('formatmu')}`,
  [`Can you outrun ${S('Mean Green?')}`]: `Bisa kabur dari ${S('Mean Green?')}`,
  [`Hide and ${S('seek')}`]: `Petak ${S('umpet')}`,
  [`This drop’s ${S('reads')}`]: `${S('Bacaan')} edisi ini`,
  [`Two is ${S('cheaper')}`]: `Berdua lebih ${S('hemat')}`,
  [`Just four ${S('steps')}`]: `Cuma 4 ${S('langkah')}`,
  [`Don’t get caught by ${S('something green')}`]: `Jangan sampai ketangkap ${S('si hijau')}`,
  [`Fridge, tie, ${S('tote')}`]: `Kulkas, dasi, ${S('tote')}`,
  [`Made by ${S('bookworms')}`]: `Dibikin sama ${S('bookworm')}`,
  [`All ${S('bookmarks')}`]: `Semua ${S('pembatas buku')}`,
  [`More from the ${S('shelf')}`]: `Lainnya dari ${S('rak')}`,
  [`The worm is ${S('hungry')}`]: `Cacingnya ${S('lapar')}`,
  [`Your ${S('cart')}`]: `Isi ${S('keranjang')}`,
  [`Track your ${S('order')}`]: `Lacak ${S('pesananmu')}`,
  [`You climbed the ${S('ladder')}!`]: `Kamu naik ${S('tangga')}!`,
  [`Your ${S('order')}`]: `${S('Pesananmu')}`,
  [`Search ${S('results')}`]: `Hasil ${S('pencarian')}`,
  [`Roll the ${S('dice')}`]: `Lempar ${S('dadunya')}`,
};
const HP = [
  [/^(Magnetic|Clip-on) <span class="script">bookmarks<\/span>$/, (m, c) => `Pembatas buku ${S(c === 'Magnetic' ? 'magnetik' : 'clip-on')}`],
];

// dates and the shop's own pick-up wording inside longer text
const SUBS = [
  [/Self pick-up at /g, 'Ambil sendiri di '], [/Delivery within the UB area/g, 'Diantar di sekitar UB'], [/Free delivery around UB/g, 'Gratis antar di sekitar UB'],
  [/\bMay\b/g, 'Mei'], [/\bAug\b/g, 'Agu'], [/\bOct\b/g, 'Okt'], [/\bDec\b/g, 'Des'],
];

const norm = s => s.replace(/\s+/g, ' ').trim();
const subs = s => SUBS.reduce((a, [re, rep]) => a.replace(re, rep), s);
function tr1(k) {
  if (Object.hasOwn(T, k)) return T[k];
  for (const [re, rep] of P) if (re.test(k)) return subs(k.replace(re, rep));
  for (const sep of [' · ', ' + ']) {
    if (!k.includes(sep)) continue;
    const parts = k.split(sep), out = parts.map(p => tr1(p) ?? p);
    if (out.some((x, i) => x !== parts[i])) return out.join(sep);
  }
  const s2 = subs(k);
  return s2 !== k ? s2 : null;
}
function tr(s) {
  const k = norm(s);
  if (!k) return null;
  const out = tr1(k);
  return out != null && out !== k ? s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0] : null;
}

/* ---------- applying it to the page ---------- */
const SKIP = 'script,style,textarea,pre,[data-noi18n],.order-code';
const ATTRS = ['placeholder', 'aria-label', 'title'];
const texts = new Map();   // text node → [english, indonesian]
const attrs = new Map();   // element → { attr: [english, indonesian] }
const htmls = new Map();   // heading → [english html, indonesian html]
let obs = null;

function translateAll() {
  const root = document.documentElement;
  for (const el of root.querySelectorAll('h1, h2')) {
    if (!el.children.length || el.closest(SKIP)) continue;
    const prev = htmls.get(el);
    if (prev && el.innerHTML === prev[1]) continue;
    const k = norm(el.innerHTML);
    let out = H[k];
    if (out == null) for (const [re, rep] of HP) if (re.test(k)) { out = k.replace(re, rep); break; }
    if (out == null) continue;
    htmls.set(el, [el.innerHTML, out]);
    el.innerHTML = out;
    for (const n of textNodes(el)) texts.set(n, [n.data, n.data]);   // already Indonesian
  }
  for (const n of textNodes(root)) {
    const prev = texts.get(n);
    if (prev && n.data === prev[1]) continue;
    const out = tr(n.data);
    if (out == null) continue;
    texts.set(n, [n.data, out]);
    n.data = out;
  }
  for (const el of root.querySelectorAll(ATTRS.map(a => `[${a}]`).join(','))) {
    if (el.closest(SKIP) && !el.matches('textarea')) continue;
    let rec = attrs.get(el);
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v == null || (rec?.[a] && rec[a][1] === v)) continue;
      const out = tr(v);
      if (out == null) continue;
      rec ||= {}; rec[a] = [v, out]; attrs.set(el, rec);
      el.setAttribute(a, out);
    }
  }
}
function textNodes(root) {
  const out = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.data.trim() && !n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  while (w.nextNode()) out.push(w.currentNode);
  return out;
}
function restoreAll() {
  for (const [n, [en, id]] of texts) if (n.isConnected && n.data === id) n.data = en;
  for (const [el, rec] of attrs) for (const a in rec) if (el.getAttribute(a) === rec[a][1]) el.setAttribute(a, rec[a][0]);
  for (const [el, [en, id]] of htmls) if (el.isConnected && el.innerHTML === id) el.innerHTML = en;
  texts.clear(); attrs.clear(); htmls.clear();
}

const OBS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
function quietly(fn) { obs?.disconnect(); try { fn(); } finally { obs?.observe(document.documentElement, OBS); } }

function paintButtons() {
  const id = lang() === 'id';
  for (const b of document.querySelectorAll('[data-lang]')) {
    b.textContent = id ? 'EN' : 'ID';
    b.setAttribute('aria-label', id ? 'Switch to English' : 'Ganti ke Bahasa Indonesia');
    b.title = id ? 'English' : 'Bahasa Indonesia';
  }
}
export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  document.documentElement.lang = l;
  quietly(() => { if (l === 'id') translateAll(); else restoreAll(); paintButtons(); });
}

let started = false;
export function startI18n() {
  quietly(paintButtons);
  if (started) { if (lang() === 'id') quietly(translateAll); return; }
  started = true;
  document.documentElement.lang = lang();
  obs = new MutationObserver(() => { if (lang() === 'id') quietly(translateAll); });
  document.addEventListener('click', e => { if (e.target.closest('[data-lang]')) setLang(lang() === 'id' ? 'en' : 'id'); });
  addEventListener('storage', e => { if (e.key === KEY) setLang(lang()); });   // other tabs follow
  quietly(() => { if (lang() === 'id') translateAll(); });
}
