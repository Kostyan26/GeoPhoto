require('dotenv').config();
const pool = require('./config/db');

const username = process.argv[2];

if (!username) {
    console.log('Использование: node create-admin.js <имя_пользователя>');
    process.exit(1);
}

async function makeAdmin() {
    const result = await pool.query(
        'UPDATE users SET is_staff = true WHERE username = $1 RETURNING id, username, is_staff',
        [username]
    );
    if (result.rows.length === 0) {
        console.log('Пользователь не найден:', username);
    } else {
        console.log('Готово:', result.rows[0]);
    }
    await pool.end();
}

makeAdmin().catch(function(err) {
    console.error(err);
    process.exit(1);
});
