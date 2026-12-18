const $ = (id) => document.getElementById(id);
const salah = (id, teks) => { $(id).textContent = teks; $(id).hidden = !teks; };
const cek = () => {
  const email = $('email').value.trim();
  const sandi = $('sandi').value;
  let ok = true;
  if (!email) { salah('galat-email', 'Email wajib diisi'); ok = false; }
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { salah('galat-email', 'Format email tidak valid'); ok = false; }
  else salah('galat-email', '');
  if (!sandi) { salah('galat-sandi', 'Password wajib diisi'); ok = false; }
  else if (sandi.length < 8) { salah('galat-sandi', 'Password minimal 8 karakter'); ok = false; }
  else salah('galat-sandi', '');
  return ok;
};
let disentuh = false;
const perbarui = () => {
  const lengkap = $('email').value.trim() !== '' && $('sandi').value !== '';
  $('kirim').disabled = !lengkap;
  if (disentuh) cek();
};
$('email').addEventListener('input', () => { disentuh = true; perbarui(); });
$('sandi').addEventListener('input', () => { disentuh = true; perbarui(); });
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!cek()) return;
  if ($('email').value.trim() === 'admin@contoh.id' && $('sandi').value === 'Rahasia123') {
    salah('galat-form', '');
    $('halaman-masuk').hidden = true;
    $('halaman-beranda').hidden = false;
    $('sambutan').textContent = 'Selamat datang, admin@contoh.id';
    document.title = 'Beranda - Contoh';
    location.hash = '#beranda';
  } else {
    salah('galat-form', 'Email atau password salah');
  }
});
$('keluar').addEventListener('click', () => {
  $('halaman-beranda').hidden = true;
  $('halaman-masuk').hidden = false;
  $('sandi').value = '';
  document.title = 'Masuk - Contoh';
  location.hash = '#masuk';
  perbarui();
});
