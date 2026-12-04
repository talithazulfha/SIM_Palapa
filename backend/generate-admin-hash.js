const bcrypt = require('bcrypt');

async function main() {
  const password = 'admin123';
  const hash = await bcrypt.hash(password, 10);
  
  console.log('Password :', password);
  console.log('Hash     :', hash);
  console.log('');
  console.log('Gunakan hash ini di SQL:');
  console.log(`UPDATE akun SET password_hash = '${hash}' WHERE username = 'admin';`);
}

main();