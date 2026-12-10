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
  'Your bookworm era starts here.': 'Era bookworm kamu dimulai di sini.',
  'Clip-on bookmarks': 'Pembatas buku clip-on', 'Magnetic bookmarks': 'Pembatas buku magnetik',
  'Track my order': 'Lacak pesananku', 'Say hi': 'Sapa kami', 'WhatsApp us': 'Chat kami di WhatsApp',
  // settings from the shop (as first set up)
  'Pre-order open 4–7 Dec 2026 · Pick-up 11 Dec at FIB A UB': 'Pre-order dibuka 4–7 Des 2026 · Ambil 11 Des di FIB A UB',
  'Pre-order open 5–8 Dec 2026 · Pick-up 11 Dec at FIB A UB': 'Pre-order dibuka 5–8 Des 2026 · Ambil 11 Des di FIB A UB',
  'Pre-order open 5–7 Dec 2026 · Pick-up 11 Dec at FIB A UB': 'Pre-order dibuka 5–7 Des 2026 · Ambil 11 Des di FIB A UB',
  'Self pick-up at FIB A UB': 'Ambil sendiri di FIB A UB',
  'Delivery within the UB area': 'Antar di sekitar UB',
  'Free delivery around UB': 'Gratis antar di sekitar UB',
  'A small bookmark shop from Malang, made by readers for readers.': 'Toko pembatas buku kecil dari Malang, dibuat oleh pembaca untuk pembaca.',
  'Every design starts from a book we love.': 'Setiap desain berawal dari buku yang kami cintai.',
  // catalogue
  'Magnetic': 'Magnetik', 'Clip-on': 'Clip-on', 'Bundle': 'Paket', 'Mix': 'Campur',
  'Clips onto your page. Also your tie, tote or lanyard.': 'Dijepit di halaman. Bisa juga di dasi, tote bag, atau lanyard.',
  'Folds over the page and holds with a magnet.': 'Dilipat di halaman dan menempel dengan magnet.',
  'One of each. The most-picked combo.': 'Satu dari masing-masing. Kombo paling laris.',
  'Two clip-ons, any designs.': 'Dua clip-on, desain bebas.',
  'Two magnetics, any designs.': 'Dua magnetik, desain bebas.',
  'Your favourite character, quote or book.': 'Karakter, kutipan, atau buku favoritmu.',
  'Tell us the idea, or send your own design.': 'Ceritakan idenya, atau kirim desainmu sendiri.',
  'Sold out': 'Habis', 'Describe it': 'Ceritakan idemu', 'Customise': 'Kustomisasi', 'Add to cart': 'Masukkan keranjang', 'your idea': 'idemu',
  'Choose designs': 'Pilih desain', 'Unavailable': 'Tidak tersedia', 'View cart': 'Lihat keranjang',
  'Close': 'Tutup', '· tap to zoom': '· ketuk untuk zoom', '· point at it to zoom': '· arahkan kursor untuk zoom', '· pinch to zoom': '· cubit untuk zoom', 'Close close-up': 'Tutup', 'Close-up': 'Tampilan dekat',
  'Previous': 'Sebelumnya', 'Next': 'Berikutnya', 'Decrease': 'Kurangi', 'Increase': 'Tambah', 'Quantity': 'Jumlah',
  'in cart': 'di keranjang', 'already in your cart': 'sudah di keranjangmu', 'In your cart': 'Di keranjangmu', 'One less': 'Kurangi satu', 'One more': 'Tambah satu', 'Remove from cart': 'Hapus dari keranjang',
  'Back to the shop': 'Kembali ke toko',
  // home
  'Bookworm · Magnetic & Clip-on Bookmarks': 'Bookworm · Pembatas Buku Magnetik & Clip-on',
  'Magnetic & clip-on bookmarks': 'Pembatas buku magnetik & clip-on',
  'Bookmarks for the books that wrecked you.': 'Pembatas buku untuk buku-buku yang bikin hatimu remuk.',
  'Nine books, ten designs, one very nosy worm.': 'Sembilan buku, sepuluh desain, satu cacing yang kepo banget.',
  'Shop bookmarks': 'Belanja pembatas buku', 'Bundle & save': 'Paket hemat', 'Orders closed for now': 'Pesanan sedang ditutup',
  'Two ways to hold your place': 'Dua cara menandai halaman',
  'The shelf': 'Rak buku', 'Tap any design for a close-up.': 'Ketuk desain untuk lihat lebih dekat.',
  'See all designs →': 'Lihat semua desain →',
  'Pick every design yourself. Add as many as you like.': 'Pilih sendiri semua desainnya. Tambah sebanyak yang kamu mau.',
  'How to order': 'Cara pesan',
  'Pick your designs': 'Pilih desainmu', 'Singles or bundles,': 'Satuan atau paket,', 'mixed in one cart.': 'dicampur dalam satu keranjang.',
  'Pay online': 'Bayar online', 'QRIS or transfer,': 'QRIS atau transfer,', 'then upload the proof.': 'lalu unggah buktinya.', 'QRIS or transfer, then upload the proof.': 'QRIS atau transfer, lalu unggah buktinya.',
  'We confirm': 'Kami konfirmasi', 'Your order number lands instantly.': 'Nomor pesananmu langsung muncul.',
  'We check it and confirm.': 'Kami cek lalu konfirmasi.',
  'Collect it': 'Ambil pesananmu', 'Pick up at FIB A UB,': 'Ambil di FIB A UB,', 'or get it delivered around UB.': 'atau diantar di sekitar UB.',
  'or delivered around UB.': 'atau diantar di sekitar UB.',
  'More than a bookmark': 'Lebih dari pembatas buku',
  'Magnets hold your page, and your grocery list too.': 'Magnetnya menahan halamanmu, juga daftar belanjaanmu.',
  'Clip-ons ride on ties, lanyards and bag straps.': 'Clip-on bisa nempel di dasi, lanyard, dan tali tas.',
  'Find yours': 'Cari punyamu', 'About us': 'Tentang kami',
  // the Bookworm app (footer button + how-to sheet)
  'Get the Bookworm app': 'Dapatkan aplikasi Bookworm',
  'No download needed.': 'Tanpa perlu download.',
  'No download, no app store. It’s on your home screen in seconds.': 'Tanpa download, tanpa app store. Langsung ada di layar utama HP-mu dalam hitungan detik.',
  'Track this order in one tap': 'Lacak pesanan ini sekali ketuk', 'Get the Bookworm app. No download needed.': 'Pakai aplikasi Bookworm. Tanpa perlu download.',
  'Get the app': 'Dapatkan aplikasinya',
  'Get updates on this order': 'Dapat kabar pesanan ini', 'Updates are on': 'Kabar pesanan aktif', 'Notifications are blocked': 'Notifikasi diblokir',
  'Add the Bookworm app to get a notification when it’s ready. No download needed.': 'Pakai aplikasi Bookworm untuk dapat notifikasi saat pesananmu siap. Tanpa perlu download.',
  'A notification when it’s confirmed and ready for pick-up.': 'Notifikasi saat pesanan dikonfirmasi dan siap diambil.',
  'We’ll send a notification when this order changes.': 'Kami kirim notifikasi kalau ada kabar baru soal pesanan ini.',
  'To get updates on this order, allow notifications for this site in your settings.': 'Untuk dapat kabar pesanan ini, izinkan notifikasi untuk situs ini di pengaturan.',
  'Turn on': 'Aktifkan', 'Turn off': 'Matikan',
  'Couldn’t turn on updates. Please try again.': 'Gagal mengaktifkan kabar pesanan. Coba lagi ya.',
  'Couldn’t turn off updates. Please try again.': 'Gagal mematikan kabar pesanan. Coba lagi ya.',
  // (button names in quotes are the phone's own words: in Indonesian they're the ones an Indonesian-language phone shows)
  'Tap the Share button': 'Ketuk tombol Bagikan',
  '. If you don’t see it, tap ••• next to the address bar first.': '. Kalau tidak ada, ketuk ••• di samping kolom alamat dulu.',
  'Tap “Add to Home Screen”. If it isn’t there, tap “View More”.': 'Ketuk “Tambah ke Layar Utama”. Kalau tidak ada, ketuk “Lihat Lainnya”.',
  'Tap “Add”.': 'Ketuk “Tambah”.',
  'Tap your browser’s menu (the three dots ⋮).': 'Ketuk menu browser-mu (titik tiga ⋮).',
  'Tap “Install”, “Add to Home screen” or “Install and create shortcut”.': 'Ketuk “Instal”, “Tambahkan ke Layar utama”, atau “Instal dan buat pintasan”.',
  'In the menu bar, click File, then “Add to Dock”.': 'Di bilah menu, klik File, lalu “Tambahkan ke Dock”.',
  'Click the install icon at the right end of the address bar.': 'Klik ikon instal di ujung kanan kolom alamat.',
  'No icon? Open the browser menu (⋮ or •••) and look for “Install” or “Apps”.': 'Tidak ada ikonnya? Buka menu browser (⋮ atau •••) dan cari “Instal” atau “Aplikasi”.',
  // "Something is coming" teaser (home page)
  'Something is': 'Sesuatu akan', 'coming': 'datang',
  'We can’t say what it is yet. Follow us so you’re the first to know.': 'Belum bisa kami kasih tahu sekarang. Follow kami biar kamu yang pertama tahu.',
  'Follow us on Instagram': 'Follow kami di Instagram',
  // shop
  'Your cart · Bookworm': 'Keranjang · Bookworm', 'Build a bundle · Bookworm': 'Buat paket · Bookworm',
  'Your order · Bookworm': 'Pesananmu · Bookworm', 'Bookmark · Bookworm': 'Pembatas buku · Bookworm',
  'Shop · Bookworm': 'Toko · Bookworm', 'Search · Bookworm': 'Cari · Bookworm', 'Bundles · Bookworm': 'Paket · Bookworm',
  'Magnetic bookmarks · Bookworm': 'Pembatas buku magnetik · Bookworm', 'Clip-on bookmarks · Bookworm': 'Pembatas buku clip-on · Bookworm',
  'Tap a design for a close-up and the details.': 'Ketuk desain untuk lihat dekat dan detailnya.',
  'Choose every design yourself.': 'Pilih sendiri semua desainnya.', 'Add as many bundles as you like.': 'Tambah paket sebanyak yang kamu mau.',
  'All': 'Semua', 'save': 'hemat', 'Categories': 'Kategori',
  'Pick the designs, pay less.': 'Pilih desainnya, bayar lebih murah.',
  'Want just one? Singles are always available at the regular price.': 'Mau satu aja? Satuan selalu ada dengan harga normal.',
  'Buying two?': 'Beli dua?', 'See bundles': 'Lihat paket',
  'Search by book, author or number': 'Cari judul, penulis, atau nomor',
  'Nothing matches': 'Tidak ada yang cocok dengan', 'No luck.': 'Belum ketemu.',
  'Try another title or author, or ask us for a custom one.': 'Coba judul atau penulis lain, atau pesan yang custom.',
  'Clear search': 'Hapus pencarian', 'Suggestions': 'Saran', 'No matches yet. Try a title or author.': 'Belum ada yang cocok. Coba judul atau penulis.', 'Make it custom': 'Pesan custom',
  'We couldn’t load the shop. Check your connection and refresh.': 'Toko gagal dimuat. Cek koneksimu lalu muat ulang.',
  // product
  'We couldn’t load this bookmark. Check your connection and refresh.': 'Pembatas buku ini gagal dimuat. Cek koneksimu lalu muat ulang.',
  'That bookmark has wandered off the shelf.': 'Pembatas buku itu sudah kabur dari rak.',
  'Standing up': 'Berdiri', 'Side one': 'Sisi satu', 'Side two': 'Sisi dua', 'Both sides': 'Kedua sisi',
  'Open close-up': 'Buka tampilan dekat', 'your idea here': 'idemu di sini', 'Tap to zoom': 'Ketuk untuk zoom',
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
  'e.g. Front: Heathcliff on the moors. Back: ‘whatever our souls are made of’': 'Misalnya: Depan: Heathcliff di padang rumput. Belakang: ‘whatever our souls are made of’',
  'I have my design': 'Aku udah punya desain', 'Upload it and we’ll print it as is.': 'Unggah, kami cetak apa adanya.', 'Upload it and place it on the bookmark.': 'Unggah, lalu atur posisinya di pembatas buku.',
  'Choose file': 'Pilih file', 'PNG, JPG or PDF · max 15 MB': 'PNG, JPG atau PDF · maks 15 MB',
  'Describe your design': 'Ceritakan desainmu', '(character, quote, book, colours)': '(karakter, kutipan, buku, warna)',
  'Anything to add?': 'Ada tambahan?', '(optional · size, which side, colours)': '(opsional · ukuran, sisi mana, warna)',
  'e.g. Heathcliff on the moors with ‘whatever our souls are made of’': 'mis. Heathcliff di padang rumput dengan ‘whatever our souls are made of’',
  'e.g. Front only, keep the white border': 'mis. Depan saja, border putihnya tetap',
  'Tell us a little about the design first.': 'Ceritakan sedikit soal desainnya dulu.',
  'We’ll confirm the sketch with you on WhatsApp.': 'Sketsanya kami konfirmasi lewat WhatsApp.',
  'We’ll check the file and message you on WhatsApp if anything needs fixing.': 'Filenya kami cek dan kami kabari lewat WhatsApp kalau ada yang perlu diperbaiki.',
  'Orders closed': 'Pesanan ditutup', 'Bundle it': 'Jadikan paket',
  'How it works': 'Cara kerjanya', 'Pre-order & pick-up': 'Pre-order & pengambilan', 'Payment': 'Pembayaran',
  'Pay by QRIS or bank transfer and upload your proof.': 'Bayar lewat QRIS atau transfer bank, lalu unggah buktinya.',
  'Choose your design file first.': 'Pilih file desainmu dulu.',
  'That file is too big (max 15 MB).': 'Filenya terlalu besar (maks 15 MB).',
  'Please use a PNG, JPG or PDF file.': 'Pakai file PNG, JPG, atau PDF ya.',
  'Your browser couldn’t keep this file. Try another browser, or send it to us on WhatsApp after ordering.': 'Browser-mu tidak bisa menyimpan file ini. Coba browser lain, atau kirim ke kami lewat WhatsApp setelah pesan.',
  'Your browser couldn’t keep this file. Send it to us on WhatsApp after ordering.': 'Browser-mu tidak bisa menyimpan file ini. Kirim ke kami lewat WhatsApp setelah pesan.',
  // cart
  'We couldn’t load your cart. Check your connection and refresh.': 'Keranjang gagal dimuat. Cek koneksimu lalu muat ulang.',
  'Your cart is empty.': 'Keranjangmu kosong.', 'Feed it a bookmark or two.': 'Kasih makan satu-dua pembatas buku.',
  'Browse bookmarks': 'Lihat pembatas buku', 'Tip:': 'Tips:', 'Build it': 'Buat paketnya', '← Keep shopping': '← Lanjut belanja',
  'Summary': 'Ringkasan', 'Regular price': 'Harga normal', 'Bundle savings': 'Hemat paket',
  'Fix the item marked in red before checking out.': 'Perbaiki item yang ditandai merah sebelum checkout.',
  'Orders are closed right now.': 'Pesanan sedang ditutup.',
  'Pre-order is closed. Thanks for stopping by!': 'Pre-order sudah tutup. Makasih udah mampir!', 'Follow': 'Follow',
  'for the next drop.': 'untuk drop berikutnya.', 'Pre-order closed · next drop soon': 'Pre-order tutup · drop berikutnya segera',
  'Show this at pick-up': 'Tunjukkan ini saat ambil', 'Show this when we meet': 'Tunjukkan ini saat ketemu',
  '🎟️ Show this at pick-up': '🎟️ Tunjukkan ini saat ambil', '🎟️ Show this when we meet': '🎟️ Tunjukkan ini saat ketemu', 'Your order code': 'Kode pesananmu',
  'Show this screen to us when you collect your order.': 'Tunjukkan layar ini ke kami saat ambil pesanan.',
  'Pay at pick-up': 'Bayar saat ambil', 'Pay when we meet': 'Bayar saat ketemu','Paid ✓': 'Lunas ✓',
  'Waiting for payment check': 'Bukti bayar sedang dicek',
  'Pay by QRIS or transfer.': 'Bayar lewat QRIS atau transfer.',
  'Unavailable item': 'Item tidak tersedia', 'Unavailable bundle': 'Paket tidak tersedia', 'Remove': 'Hapus',
  'Remove design file': 'Hapus file desain', 'Anything to add? (optional)': 'Ada tambahan? (opsional)',
  'Describe your custom design': 'Ceritakan desain custom-mu', 'Anything to add about your design': 'Tambahan soal desainmu',
  'Replace design file': 'Ganti file desain', 'Or upload your own design': 'Atau unggah desainmu sendiri',
  // placing your own design on the bookmark
  'Any shape works. A tall, sharp picture prints best. After you choose it, you can place it on the bookmark.': 'Bentuk apa pun bisa. Gambar yang memanjang ke atas dan tajam paling bagus hasil cetaknya. Setelah dipilih, kamu bisa atur posisinya di pembatas buku.',
  'Place it on the bookmark': 'Atur di pembatas buku', 'Placed on the bookmark': 'Sudah diatur di pembatas buku', '✓ Placed on the bookmark': '✓ Sudah diatur di pembatas buku',
  'Any shape works. You can place it on the bookmark next.': 'Bentuk apa pun bisa. Setelah ini kamu bisa atur posisinya.',
  'Magnetic bookmarks have a front and a back. Anything outside the line gets cut off.': 'Pembatas buku magnet punya sisi depan dan belakang. Bagian di luar garis akan terpotong.',
  'The back uses the same picture as the front, unless you choose a different one.': 'Sisi belakang pakai gambar yang sama dengan depan, kecuali kamu pilih gambar lain.',
  'The back has its own picture.': 'Sisi belakang pakai gambarnya sendiri.',
  'Front': 'Depan', 'Back': 'Belakang', 'Side': 'Sisi', 'Same picture': 'Gambar yang sama', 'Different picture': 'Gambar lain', 'Change picture': 'Ganti gambar',
  'This file can’t be shown here. Use a PNG or JPG for the back, or send it to us on WhatsApp.': 'File ini tidak bisa ditampilkan di sini. Pakai PNG atau JPG untuk sisi belakang, atau kirim lewat WhatsApp.',
  'Not placed yet': 'Belum diatur', 'Change placement': 'Ubah posisi', 'Change': 'Ubah',
  'We’ll print this file as it is. Tell us below if anything needs moving.': 'File ini kami cetak apa adanya. Tulis di bawah kalau ada yang perlu digeser.',
  'This is the front of the magnetic bookmark. Anything outside the line gets cut off.': 'Ini sisi depan pembatas buku magnet. Bagian di luar garis akan terpotong.',
  'Clip-ons are cut around the shape of your picture. They’re 12 cm tall, and the width follows your picture.': 'Clip-on dipotong mengikuti bentuk gambarmu. Tingginya 12 cm, lebarnya mengikuti gambarmu.',
  '12 × 3 cm open, 6 × 3 cm folded': '12 × 3 cm dibuka, 6 × 3 cm dilipat',
  '12 cm tall, width fits your picture': 'Tinggi 12 cm, lebar sesuai gambar',
  'Drag to move. Pinch or use the slider to resize.': 'Geser untuk memindahkan. Cubit atau pakai slider untuk ubah ukuran.',
  'Turn': 'Putar', 'Fit inside': 'Muat semua', 'Fill': 'Penuhi', 'Centre': 'Tengahkan', 'Save': 'Simpan', 'Saving…': 'Menyimpan…', 'Cancel': 'Batal',
  'This picture is quite small for this size, so it may print a little blurry. A bigger file will look sharper.': 'Gambar ini agak kecil untuk ukuran ini, jadi hasil cetaknya bisa sedikit buram. File yang lebih besar akan lebih tajam.',
  'Anything we should know?': 'Ada yang perlu kami tahu?', 'Anything we should know? (optional)': 'Ada yang perlu kami tahu? (opsional)', 'Anything we should know about your design': 'Ada yang perlu kami tahu soal desainmu',
  'e.g. Leave out the text at the bottom, don’t crop the corners': 'mis. Tulisan di bawahnya dihilangkan, sudutnya jangan dipotong', '(optional)': '(opsional)',
  'e.g. Keep the bottom corner as it is, keep the white border': 'mis. Sudut bawahnya biarkan seperti ini, border putihnya tetap',
  'Your design on the bookmark. Drag to move it, pinch to resize.': 'Desainmu di pembatas buku. Geser untuk memindahkan, cubit untuk ubah ukuran.',
  'Which bookmark': 'Pembatas buku yang mana', 'Have a finished design? Upload it here.': 'Punya desain jadi? Unggah di sini.',
  'Not uploaded yet. Choose the file again when you’re ready.': 'Belum terunggah. Pilih filenya lagi kalau sudah siap.',
  'Change design': 'Ganti desain', 'missing': 'kosong', 'Number of bundles': 'Jumlah paket',
  'Remove last bundle': 'Hapus paket terakhir', 'Add another bundle': 'Tambah paket lagi', 'Edit designs': 'Ubah desain',
  'This design is no longer available.': 'Desain ini sudah tidak tersedia.', 'Sold out, please remove it.': 'Habis, hapus dulu ya.',
  'Describe your custom design or upload it.': 'Ceritakan desain custom-mu atau unggah filenya.',
  'This bundle is no longer available.': 'Paket ini sudah tidak tersedia.', 'Pick a design for every slot.': 'Pilih desain untuk setiap slot.',
  // bundle builder
  'We couldn’t load bundles. Check your connection and refresh.': 'Paket gagal dimuat. Cek koneksimu lalu muat ulang.',
  'That bundle isn’t available right now.': 'Paket itu sedang tidak tersedia.',
  'How many bundles?': 'Berapa paket?', 'Each bundle gets its own designs. Tap a slot to choose.': 'Tiap paket punya desainnya sendiri. Ketuk slot untuk memilih.',
  'Choose design': 'Pilih desain', 'Breadcrumb': 'Navigasi', 'Review & save': 'Cek & simpan', 'Review & add': 'Cek & tambahkan',
  'Save bundle': 'Simpan paket', 'Keep editing': 'Lanjut edit',
  // checkout
  'We couldn’t load checkout. Check your connection and refresh.': 'Checkout gagal dimuat. Cek koneksimu lalu muat ulang.',
  '← Cart': '← Keranjang', 'Your details': 'Data kamu', 'Full name': 'Nama lengkap', 'Please enter your name.': 'Masukkan namamu.',
  'WhatsApp number': 'Nomor WhatsApp', '(we’ll confirm here)': '(kami konfirmasi di sini)',
  'Please enter a valid WhatsApp number.': 'Masukkan nomor WhatsApp yang valid.', '(optional)': '(opsional)', '@yourhandle': '@usernamemu',
  'Pick-up or delivery': 'Ambil atau diantar', 'We’ll arrange the time with you on WhatsApp.': 'Waktunya kita atur bareng lewat WhatsApp.',
  'Delivery address': 'Alamat pengantaran', 'Please enter your delivery address.': 'Masukkan alamat pengantaranmu.',
  'Where on campus should we bring it?': 'Mau diantar ke mana di kampus?', 'Faculty / area': 'Fakultas / area',
  'Please tell us the faculty or area.': 'Isi fakultas atau areanya, ya.', 'Building, floor / room': 'Gedung, lantai / ruang',
  'Landmark / where to meet': 'Patokan / titik ketemu', 'e.g. FIB': 'mis. FIB', 'e.g. Gedung A, 2nd floor': 'mis. Gedung A, lantai 2',
  'e.g. in front of the canteen': 'mis. depan kantin',
  'Once your payment’s in, we’ll start working on your order.': 'Setelah pembayaranmu masuk, pesananmu langsung kami kerjakan.',
  'Amount to pay': 'Jumlah yang dibayar', 'We’ll send the payment details on WhatsApp right after you order.': 'Detail pembayaran kami kirim lewat WhatsApp setelah kamu pesan.',
  'Proof of payment': 'Bukti pembayaran', '(you can also upload it later)': '(bisa juga diunggah nanti)', 'Don’t forget to upload your proof of payment.': 'Jangan lupa unggah bukti pembayaranmu ya.', 'Choose photo': 'Pilih foto',
  'No file yet': 'Belum ada file',
  'Notes': 'Catatan', 'Anything we should know?': 'Ada yang perlu kami tahu?',
  'Your order': 'Pesananmu', 'Review order': 'Cek pesanan', 'Review your order': 'Cek pesananmu', 'Name': 'Nama', 'Collect': 'Pengambilan',
  'Cash on pick-up / delivery': 'Tunai saat ambil / diantar', 'proof attached': 'bukti terlampir', 'proof later': 'bukti menyusul',
  'Place order': 'Buat pesanan', 'Edit': 'Ubah', 'Placing order…': 'Memproses pesanan…', 'Uploading your design…': 'Mengunggah desainmu…',
  'Uploading proof…': 'Mengunggah bukti…', 'Uploading…': 'Mengunggah…',
  // order page
  'Orders placed on this device.': 'Pesanan dari perangkat ini.', 'No orders on this device yet.': 'Belum ada pesanan di perangkat ini.',
  'Use the link from your order page or WhatsApp.': 'Pakai link dari halaman pesanan atau WhatsApp.',
  'Start shopping': 'Mulai belanja', 'My orders': 'Pesananku',
  'Your order is in. Save the link to come back to this page.': 'Pesananmu sudah masuk. Simpan link-nya supaya bisa kembali ke halaman ini.',
  'Here’s where things stand.': 'Ini status terbarunya.',
  'This order was cancelled. Message us if that’s a surprise.': 'Pesanan ini dibatalkan. Kabari kami kalau ini tidak terduga.',
  'Order progress': 'Progres pesanan', 'Received': 'Diterima', 'Confirmed': 'Dikonfirmasi', 'Making': 'Dibuat', 'Done': 'Selesai',
  'Your order is saved, but the payment proof didn’t upload. Please try again below.': 'Pesananmu tersimpan, tapi bukti bayar gagal terunggah. Coba lagi di bawah ya.',
  'Your order is saved, but your design file didn’t upload. Please add it again below.': 'Pesananmu tersimpan, tapi file desainmu gagal terunggah. Tambahkan lagi di bawah ya.',
  'Pay on pick-up': 'Bayar saat ambil', 'Waiting for payment': 'Menunggu pembayaran', 'Proof received, checking': 'Bukti diterima, sedang dicek',
  'Paid': 'Lunas', 'Proof not accepted, please re-upload': 'Bukti ditolak, unggah ulang ya', 'Refunded': 'Dana dikembalikan',
  'We’ll send payment details on WhatsApp.': 'Detail pembayaran kami kirim lewat WhatsApp.',
  'Upload proof of payment': 'Unggah bukti pembayaran', 'Screenshot of the transfer is perfect.': 'Screenshot transfer sudah cukup.',
  'Items': 'Item', 'Your design files': 'File desainmu', '✓ Received': '✓ Diterima',
  'Have a finished design? Upload it here and we’ll print it as is.': 'Punya desain jadi? Unggah di sini, kami cetak apa adanya.',
  'Add another file': 'Tambah file lain', 'Upload design': 'Unggah desain', 'Delivery to:': 'Diantar ke:',
  'Send to Bookworm on WhatsApp': 'Kirim ke Bookworm lewat WhatsApp', 'Copy order link': 'Salin link pesanan', 'Download ticket': 'Unduh tiket',
  'Back to shop': 'Kembali ke toko', 'Link copied ✓': 'Link tersalin ✓',
  // invite a friend (order page)
  '🎲 Invite a friend, get a dice roll': '🎲 Ajak teman, dapat lemparan dadu',
  'Send your link to a friend. When they order through it and pay, you get an extra dice roll on your board.':
    'Kirim link kamu ke teman. Kalau mereka pesan lewat link ini dan sudah bayar, kamu dapat satu lemparan dadu tambahan.',
  'One roll for each friend.': 'Satu lemparan untuk setiap teman.',
  'Invite a friend for an extra roll →': 'Ajak teman, dapat lemparan tambahan →',
  'Share on WhatsApp': 'Bagikan di WhatsApp', 'Send to a friend': 'Kirim ke teman', 'Copy link': 'Salin link', 'Share': 'Bagikan', 'Copy invite link': 'Salin link undangan',
  // Bookworm board (game)
  'Bookworm board · Bookworm': 'Papan Bookworm · Bookworm', 'Open the board from your order page.': 'Buka papannya dari halaman pesananmu.',
  '← Your order': '← Pesananmu', 'One roll for every bookmark you order.': 'Satu lemparan untuk setiap pembatas buku yang kamu pesan.',
  'Reach square 30 for a free bookmark.': 'Capai kotak 30 untuk pembatas buku gratis.',
  // Games banner on the homepage
  'New game': 'Game baru', 'Play the full game →': 'Main game lengkapnya →', 'tap me!': 'tap aku!',
  'FREE': 'GRATIS', 'bookmark!': 'pembatas!',
  'More games are hatching': 'Game lain sedang menetas',
  'Follow us so you don’t miss the next one.': 'Follow kami biar nggak ketinggalan game berikutnya.',
  'Start': 'Mulai', 'Free bookmark': 'Pembatas gratis', 'Roll the dice': 'Lempar dadu', 'How to play': 'Cara main',
  'Every bookmark you order gives you one roll.': 'Setiap pembatas buku yang kamu pesan = satu lemparan.',
  'Yellow ladder: climb up!': 'Tangga kuning: naik!', 'Mean Green moves after every roll, always lurking somewhere ahead. Land on his square and he chases you back 8 squares!': 'Mean Green pindah setiap kali kamu lempar dadu, selalu mengintai di depanmu. Kalau kamu mendarat di kotaknya, dia mengejarmu mundur 8 kotak!',
  'Your orders': 'Pesananmu', 'Track it →': 'Lacak →',
  'Select all': 'Pilih semua', 'Include in this order': 'Masukkan ke pesanan ini',
  'Untick what you want to buy later. It stays in your cart.': 'Hapus centang untuk yang mau dibeli nanti. Barangnya tetap di keranjang.',
  'Tick at least one item to check out.': 'Centang minimal satu barang untuk checkout.',
  'Only the ticked items are ordered. The rest stay in your cart for later.': 'Hanya barang yang dicentang yang dipesan. Sisanya tetap di keranjang untuk nanti.',
  'Rolling…': 'Melempar…', 'Turn sound off': 'Matikan suara', 'Turn sound on': 'Nyalakan suara',
  'Something green is lurking around…': 'Ada yang hijau berkeliaran di sekitar sini…',
  'Reach square 30 without getting caught to win a free bookmark.': 'Capai kotak 30 tanpa ketangkap untuk menang pembatas buku gratis.',
  'Play for fun: no prizes, roll as much as you like.': 'Main santai: tanpa hadiah, lempar sepuasnya.',
  // The Mean Green story (fun board chapters, comic, hide and seek)
  'Chapter 1': 'Bab 1', 'Chapter 2': 'Bab 2', 'Chapter 3': 'Bab 3', 'The climb': 'Pendakian', 'Hide and seek': 'Petak umpet',
  '🔒 Win the climb': '🔒 Menangkan pendakian', 'Coming soon': 'Segera hadir', 'Chapter 2: Hide and seek →': 'Bab 2: Petak umpet →',
  'Reach square 30 to find out what Mean Green does next…': 'Capai kotak 30 untuk tahu apa yang dilakukan Mean Green selanjutnya…',
  'Meanwhile, at square 30…': 'Sementara itu, di kotak 30…', 'Square 30. Finally.': 'Kotak 30. Akhirnya.', 'Made it…': 'Berhasil…',
  'But something was waiting at the top.': 'Tapi ada sesuatu yang menunggu di atas.', 'Climbing away from me? Cute.': 'Mau kabur dariku dengan memanjat? Lucu.',
  'What do you say?': 'Kamu jawab apa?', 'Catch me if you can!': 'Tangkap aku kalau bisa!',
  'Please… I just want to read my book.': 'Tolong… aku cuma mau baca bukuku.', '…Who even are you?': '…Kamu siapa sih?',
  'Oh, I WILL. And I’m counting FAST.': 'Oh, PASTI. Dan aku menghitung CEPAT.',
  '…Fine. I’ll count slowly. You get a head start.': '…Baiklah. Aku menghitung pelan. Kamu dapat start duluan.',
  'They call me Mean Green. I eat bookworms who never finish their books.': 'Namaku Mean Green. Aku memakan kutu buku yang tidak pernah menamatkan bukunya.',
  'Hide and seek. Tonight. In the library.': 'Petak umpet. Malam ini. Di perpustakaan.', 'If I find you… CHOMP.': 'Kalau aku menemukanmu… NYAM.',
  // the comic (Chapter 1): casual, like people talk
  'I WILL find you.': 'Kucari kau nanti!', 'Womp womp.': 'Womp womp.',
  'Come on, let me read it. It’s just 67 pages.': 'Ayolah, pinjem bentar. Cuma 67 halaman kok.',
  'No—': 'Gak—',
  'This hill was promised to me 3,000 years ago. The book too.': 'Bukit ini udah dijanjiin buat aku 3.000 tahun lalu. Bukunya juga.',
  'Source?': 'Sumber?', 'My source is the voices in the hill.': 'Sumberku adalah suara-suara di dalam bukit.',
  'Can I borrow it? I’ll give it back in 3,000 years.': 'Boleh pinjam? Nanti kukembalikan 3.000 tahun lagi.', '…Deal. Wait. Where are you going?': '…Oke. Eh. Mau ke mana kamu?',
  '…Maybe. Come back and we’ll talk about it.': '…Mungkin. Balik sini, kita bicarakan.',
  'The pink worm grabbed the book and ran.': 'Si cacing pink menyambar bukunya dan kabur.',
  'Square 30. The air is thin up here.': 'Kotak 30. Di atas sini udaranya tipis.', 'Oh. A book. On a hill. Normal.': 'Lho. Ada buku. Di atas bukit. Wajar sih.',
  'Something had been living in the hill. For years.': 'Ternyata ada yang tinggal di dalam bukit. Udah bertahun-tahun.',
  'I have been inside this hill for 400 years. That book is mine.': 'Aku sudah 400 tahun di dalam bukit ini. Buku itu punyaku.',
  'Say something.': 'Jawab sesuatu.',
  'No. It’s mine now. I licked it.': 'Nggak. Sekarang punyaku. Sudah kujilat.', 'You LICKED it?! Run. I’m counting FAST.': 'Kamu JILAT?! Lari. Aku menghitung CEPAT.',
  'Could I just finish this chapter? It’s a really good chapter.': 'Boleh aku selesaikan bab ini dulu? Babnya bagus banget.', '…Fine. I respect literature. I’ll count slowly.': '…Baiklah. Aku menghargai sastra. Aku menghitung pelan.',
  '…Are you my dad?': '…Kamu ayahku?', 'No. I’m Mean Green. I eat bookworms who don’t finish their books.': 'Bukan. Aku Mean Green. Aku makan kutu buku yang tidak menamatkan bukunya.',
  'Square 30. 29 squares of climbing. Zero legs.': 'Kotak 30. 29 kotak dipanjat. Tanpa kaki.',
  'A BOOK. Just lying here. Unsupervised.': 'BUKU. Tergeletak begitu saja. Tanpa penjagaan.',
  'Plot twist: the hill had a landlord.': 'Plot twist: bukit ini ada pemiliknya.',
  'Oh look. A snack that brought its own reading material.': 'Wah. Camilan yang bawa bacaan sendiri.',
  'Quick, say something!': 'Cepat, jawab sesuatu!',
  'Finders keepers, noodle!': 'Siapa cepat dia dapat, mi goreng!', 'NOODLE?! That’s it. I’m counting FAST.': 'MI GORENG?! Oke. Aku menghitung CEPAT.',
  'Can I at least finish the chapter? Please?': 'Boleh selesaikan bab ini dulu? Pliss?', '…Ugh, fine. Finish your chapter. I’ll count slowly.': '…Ish, ya sudah. Selesaikan babmu. Aku menghitung pelan.',
  'Sorry… who are you? A cucumber?': 'Maaf… kamu siapa? Timun?', 'A CUCUMBER?! I’m Mean Green. I eat bookworms who don’t finish their books.': 'TIMUN?! Aku Mean Green. Aku makan kutu buku yang tidak menamatkan bukunya.',
  'To be continued… Run, little worm. Chapter 2 is coming soon.': 'Bersambung… Lari, cacing kecil. Bab 2 segera hadir.',
  'Square 30. The top of the hill.': 'Kotak 30. Puncak bukit.', 'A whole book… all mine!': 'Satu buku utuh… punyaku semua!',
  'Climbing away from me? Cute. That book is MINE.': 'Mau kabur dariku dengan memanjat? Lucu. Buku itu PUNYAKU.',
  'Hide and seek. Tonight. In the library. Winner keeps the book.': 'Petak umpet. Malam ini. Di perpustakaan. Pemenangnya dapat buku itu.',
  'To be continued… Chapter 2 is coming soon.': 'Bersambung… Bab 2 segera hadir.', 'Follow @bookwormera_': 'Follow @bookwormera_',
  'The Bookworm comic is out!': 'Komik Bookworm sudah terbit!', 'Bookworm comic is out!': 'Komik Bookworm terbit!', 'See what happened': 'Lihat ceritanya',
  'New': 'Baru', 'Close this update': 'Tutup kabar ini',
  'Next chapter →': 'Bab berikutnya →', '↻ Replay': '↻ Putar ulang', 'Read the comic again': 'Baca komiknya lagi', 'Win at least once to unlock the comic.': 'Menang minimal sekali untuk membuka komiknya.',
  'Win at least once to unlock the comic': 'Menang minimal sekali untuk membuka komiknya', 'Comic locked: win at least once to unlock it': 'Komik terkunci: menang minimal sekali untuk membukanya', 'Bookworm comic': 'Komik Bookworm', 'Turn the page': 'Balik halaman',
  'He’s still looking. Follow us so you don’t miss it.': 'Dia masih nyariin. Follow kami biar gak ketinggalan.',
  'Chapter 2 is open.': 'Bab 2 terbuka.', 'Accept the challenge →': 'Terima tantangannya →', 'Maybe later': 'Nanti saja',
  'Hide and seek · Bookworm': 'Petak umpet · Bookworm',
  'Mean Green is counting. Pick a hiding spot before he opens his eyes.': 'Mean Green sedang menghitung. Pilih tempat sembunyi sebelum dia membuka mata.',
  'He checks 4 of the 6 spots…': 'Dia memeriksa 4 dari 6 tempat…',
  'Behind the bookshelf': 'Di balik rak buku', 'Inside the giant book': 'Di dalam buku raksasa', 'Under the reading lamp': 'Di bawah lampu baca',
  'In the tote bag': 'Di dalam tote bag', 'Behind the curtain': 'Di balik tirai', 'In the teacup': 'Di dalam cangkir teh',
  'Stacks': 'Rak koleksi', 'Reading room': 'Ruang baca', 'Kids’ corner': 'Pojok anak', 'Café': 'Kafe', 'Front desk': 'Meja depan', 'Lobby': 'Lobi',
  'FOUND YOU!': 'KETEMU!', 'I’m ready. Start counting!': 'Aku siap. Mulai hitung!', 'Hide again': 'Sembunyi lagi', 'Play again': 'Main lagi',
  '“This isn’t over, pink one.”': '“Ini belum selesai, si pink.”',
  'Chapter 3 is coming soon. Follow us so you don’t miss it.': 'Bab 3 segera hadir. Follow kami biar nggak ketinggalan.',
  'Chapter 2 is locked': 'Bab 2 masih terkunci', 'Go to Chapter 1': 'Ke Bab 1',
  'Reach square 30 on the fun board first. Something is waiting for you up there…': 'Capai kotak 30 di papan santai dulu. Ada sesuatu yang menunggumu di atas sana…',
  'Prize board': 'Papan hadiah', 'Play for fun': 'Main santai', 'Finish': 'Finis', 'Unlimited rolls': 'Lemparan tanpa batas',
  'Want a real prize?': 'Mau hadiah beneran?', 'Go to my prize board': 'Ke papan hadiahku',
  'Every bookmark you order gives you one roll on the prize board. Reach square 30 there for a free bookmark.': 'Setiap pembatas buku yang kamu pesan = satu lemparan di papan hadiah. Capai kotak 30 di sana untuk pembatas buku gratis.',
  'Roll as much as you like. This board is just for fun, so there are no prizes.': 'Lempar sepuasnya. Ini papan main santai, jadi tidak ada hadiah.',
  'Want a prize? Every bookmark you order gives you one roll on the prize board.': 'Mau hadiah? Setiap pembatas buku yang kamu pesan = satu lemparan di papan hadiah.',
  'Want to practise? “Play for fun” has unlimited rolls, but no prizes.': 'Mau latihan? “Main santai” punya lemparan tanpa batas, tapi tanpa hadiah.',
  'Reach square 30 to win a free bookmark code.': 'Capai kotak 30 untuk dapat kode pembatas buku gratis.',
  'The code works once your payment is confirmed.': 'Kodenya berlaku setelah pembayaranmu dikonfirmasi.',
  'All orders from your WhatsApp number share this board.': 'Semua pesanan dari nomor WhatsApp-mu memakai papan yang sama.',
  'No rolls left': 'Lemparan habis', 'Your prizes': 'Hadiahmu', 'Free bookmark code': 'Kode pembatas buku gratis',
  'Unlocks once your payment is confirmed.': 'Terbuka setelah pembayaranmu dikonfirmasi.',
  'Ready! Show this code at pick-up for one free bookmark.': 'Siap! Tunjukkan kode ini saat ambil pesanan untuk satu pembatas buku gratis.',
  'Already used. Enjoy your bookmark!': 'Sudah dipakai. Selamat menikmati pembatas bukunya!',
  'Cancelled, because an order behind it was cancelled.': 'Batal, karena pesanan terkaitnya dibatalkan.',
  'This order was cancelled, so it can’t roll dice.': 'Pesanan ini dibatalkan, jadi tidak bisa lempar dadu.',
  'Order more bookmarks to get more rolls.': 'Pesan pembatas buku lagi untuk dapat lemparan.',
  'Your free bookmark code is below.': 'Kode pembatas buku gratismu ada di bawah.', 'A new board starts from square 1.': 'Papan baru dimulai dari kotak 1.',
  'Your Bookworm board': 'Papan Bookworm-mu', 'Play the Bookworm board. Reach square 30 for a free bookmark.': 'Main di papan Bookworm. Capai kotak 30 untuk pembatas buku gratis.',
  'Your free bookmark code is ready.': 'Kode pembatas buku gratismu sudah siap.', 'Play': 'Main', 'See board': 'Lihat papan',
  'No dice left. Every bookmark you order gives you another roll.': 'Dadunya habis. Setiap pembatas buku yang kamu pesan memberi satu lemparan lagi.',
  'The board game needs the live database.': 'Permainan papan butuh database yang aktif.',
  // design page "How it works" + cart dice line
  'Clips onto the edge of the page, so it won’t slip out.': 'Dijepit di pinggir halaman, jadi gak bakal jatuh.',
  'Clip it on your tote, tie, lanyard or notebook too.': 'Bisa dijepit juga di tote bag, dasi, lanyard, atau buku catatan.',
  'Folds over the page and the magnet holds it, so it stays put, even in your bag.': 'Dilipat di halaman dan ditahan magnet, jadi gak geser, bahkan di dalam tas.',
  'Sticks on your fridge or anything metal between reads.': 'Bisa ditempel di kulkas atau benda besi lain saat lagi gak baca.',
  'Your own design, made to match your book.': 'Desainmu sendiri, dibuat cocok sama bukumu.',
  'Designed for the book, not a random bookmark that doesn’t match.': 'Didesain khusus buat bukunya, bukan pembatas buku random yang gak nyambung.',
  'One roll for every bookmark. Reach square 30 on the prize board to win a free bookmark.': 'Satu lemparan untuk setiap pembatas buku. Capai kotak 30 di papan hadiah untuk dapat pembatas buku gratis.',
  // errors from the server
  'Orders are closed right now. Follow @bookwormera_ for the next drop.': 'Pesanan sedang ditutup. Follow @bookwormera_ untuk drop berikutnya.',
  'Choose pick-up or delivery.': 'Pilih ambil sendiri atau diantar.', 'Choose how you’d like to pay.': 'Pilih cara bayarmu.',
  'One of your bundles is missing a design. Please check your cart.': 'Ada paket yang desainnya belum lengkap. Cek keranjangmu ya.',
  'Please describe every custom design.': 'Ceritakan setiap desain custom-mu ya.',
  'Something in your cart just sold out. Please check your cart.': 'Ada item di keranjangmu yang baru saja habis. Cek keranjangmu ya.',
  'Please check the quantities in your cart.': 'Cek lagi jumlah di keranjangmu ya.',
  'Too many orders from this number in the last hour. Message us on WhatsApp instead.': 'Terlalu banyak pesanan dari nomor ini dalam sejam terakhir. Chat kami di WhatsApp saja ya.',
  'We couldn’t find that order. Check the link and try again.': 'Pesanan tidak ditemukan. Cek link-nya lalu coba lagi.',
  'This order can’t take new design files any more. Send it to us on WhatsApp.': 'Pesanan ini sudah tidak bisa menerima file desain baru. Kirim lewat WhatsApp ya.',
  'No connection. Check your internet and try again.': 'Tidak ada koneksi. Cek internetmu lalu coba lagi.',
  'Something went wrong. Please try again, or message us on WhatsApp.': 'Ada yang salah. Coba lagi, atau chat kami di WhatsApp.',
};

/* sentences with numbers or names in them */
const tw = s => tr1(s) ?? s;
const P = [
  [new RegExp(`^${RP} each$`), '$1 per pcs'],
  [new RegExp(`^Save ${RP}$`), 'Hemat $1'],
  [new RegExp(`^save ${RP}$`), 'hemat $1'],
  [new RegExp(`^added · ${RP}$`), 'ditambahkan · $1'],
  [new RegExp(`^A bundle saves you up to ${RP}\\.$`), 'Paket bisa hemat sampai $1.'],
  [new RegExp(`^a (.+) bundle would save you ${RP} on two of these\\.$`), 'paket $1 bisa hemat $2 untuk dua di antaranya.'],
  [new RegExp(`^· you save ${RP} per bundle$`), '· kamu hemat $1 per paket'],
  [new RegExp(`^(Cash on pick-up / delivery|QRIS / bank transfer)\\. Total ${RP}\\.$`), (m, a, b) => `${a.startsWith('Cash') ? 'Tunai saat ambil / diantar' : 'QRIS / transfer bank'}. Total ${b}.`],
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
  [/^You’re on square (\d+)\. Every bookmark you order adds a roll\.$/, 'Kamu di kotak $1. Setiap pembatas buku yang kamu pesan menambah satu lemparan.'],
  [/^You’re on square (\d+)\.$/, 'Kamu di kotak $1.'],
  [/^You reached (\d+)!$/, 'Kamu sampai di kotak $1!'],
  [/^Board: your worm is on square (\d+)$/, 'Papan: cacingmu di kotak $1'],
  [/^You have (\d+) dice rolls?!$/, 'Kamu punya $1 lemparan dadu!'],
  [/^(\d+) friends? joined: \+(\d+) rolls?$/, '$1 teman sudah ikut: +$2 lemparan'],
  [/^(\d+) friends? ordered, waiting for payment$/, '$1 teman sudah pesan, menunggu pembayaran'],
  [/^Uploading design (\d+) of (\d+)…$/, 'Mengunggah desain $1 dari $2…'],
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
  [`Your bookworm ${S('era')} starts here`]: `Era ${S('bookworm')} kamu dimulai di sini`,
  [`Pick your ${S('format')}`]: `Pilih ${S('formatmu')}`,
  [`Can you outrun ${S('Mean Green?')}`]: `Bisakah kamu kabur dari ${S('Mean Green?')}`,
  [`Hide and ${S('seek')}`]: `Petak ${S('umpet')}`,
  [`This drop’s ${S('reads')}`]: `${S('Bacaan')} edisi ini`,
  [`Two is ${S('cheaper')}`]: `Berdua lebih ${S('hemat')}`,
  [`Roll the ${S('dice')}`]: `Lempar ${S('dadunya')}`,
  [`Don’t get caught by ${S('something green')}`]: `Jangan sampai ketangkap ${S('si hijau')}`,
  [`Fridge, tie, ${S('tote')}`]: `Kulkas, dasi, ${S('tote')}`,
  [`Made by ${S('bookworms')}`]: `Dibuat oleh ${S('bookworm')}`,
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
  [/Self pick-up at /g, 'Ambil sendiri di '], [/Delivery within the UB area/g, 'Antar di sekitar UB'], [/Free delivery around UB/g, 'Gratis antar di sekitar UB'],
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
