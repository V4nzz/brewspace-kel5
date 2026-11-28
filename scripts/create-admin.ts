import dotenv from 'dotenv';
import path from 'node:path';
import readline from 'node:readline';
import bcrypt from 'bcrypt';
import { Pool } from 'pg';

// 1. Explicitly load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('\x1b[31m[ERROR]\x1b[0m DATABASE_URL belum diatur di .env.local');
  process.exit(1);
}

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

// Validation rules (identical to registration endpoint)
const USERNAME_REGEX = /^\w{3,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const BCRYPT_SALT_ROUNDS = 10;

function askQuestion(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

/**
 * Prompt for password with masked characters to keep it hidden in terminal
 */
function askHiddenPassword(query: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const stdin = process.stdin;
    process.stdout.write(query);

    let password = '';
    const isRaw = stdin.isRaw;
    if (stdin.setRawMode) {
      stdin.setRawMode(true);
    }
    stdin.resume();

    const onData = (charBuffer: Buffer) => {
      const char = charBuffer.toString('utf-8');

      switch (char) {
        case '\n':
        case '\r':
        case '\u0004': // EOF
          if (stdin.setRawMode) {
            stdin.setRawMode(isRaw);
          }
          stdin.removeListener('data', onData);
          process.stdout.write('\n');
          rl.close();
          resolve(password);
          break;

        case '\u0003': // Ctrl+C
          process.stdout.write('\n');
          process.exit(1);
          break;

        case '\b':
        case '\x7f': // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
          break;

        default:
          password += char;
          process.stdout.write('*');
          break;
      }
    };

    stdin.on('data', onData);
  });
}

async function main() {
  console.log('====================================================');
  console.log('       BrewSpace - Create Demo Admin Account        ');
  console.log('====================================================\n');

  try {
    // 1. Interactive Inputs
    const usernameInput = await askQuestion('Username (3-50 karakter, alphanumeric/underscore): ');
    const username = usernameInput.trim();

    if (!USERNAME_REGEX.test(username)) {
      console.error(
        '\x1b[31m[VALIDATION ERROR]\x1b[0m Username harus 3-50 karakter dan hanya berisi huruf, angka, atau underscore.'
      );
      process.exit(1);
    }

    const nameInput = await askQuestion('Nama Lengkap (max 100 karakter): ');
    const name = nameInput.trim();

    if (name.length === 0 || name.length > 100) {
      console.error(
        '\x1b[31m[VALIDATION ERROR]\x1b[0m Nama tidak boleh kosong dan maksimal 100 karakter.'
      );
      process.exit(1);
    }

    const emailInput = await askQuestion('Email: ');
    const email = emailInput.trim().toLowerCase();

    if (!EMAIL_REGEX.test(email) || email.length > 255) {
      console.error('\x1b[31m[VALIDATION ERROR]\x1b[0m Format email tidak valid.');
      process.exit(1);
    }

    const password = await askHiddenPassword('Password (minimal 8 karakter): ');

    if (!password || password.length < 8) {
      console.error(
        '\x1b[31m[VALIDATION ERROR]\x1b[0m Password minimal 8 karakter sesuai standar proposal.'
      );
      process.exit(1);
    }

    // 2. Check existence first to avoid modifying or violating existing accounts
    const existingCheck = await pool.query(
      `SELECT username, email FROM auth_app.users WHERE username = $1 OR email = $2 LIMIT 1;`,
      [username, email]
    );

    if (existingCheck.rowCount && existingCheck.rowCount > 0) {
      const existing = existingCheck.rows[0];
      if (existing.username === username) {
        console.error(
          `\x1b[31m[CONFLICT]\x1b[0m Username "${username}" sudah digunakan oleh akun lain. Pembuatan admin dibatalkan.`
        );
      } else {
        console.error(
          `\x1b[31m[CONFLICT]\x1b[0m Email "${email}" sudah digunakan oleh akun lain. Pembuatan admin dibatalkan.`
        );
      }
      process.exit(1);
    }

    // 3. Hash password using bcrypt
    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // 4. Insert admin account with parameterized query (role is strictly 'admin' and is_active is true)
    const insertResult = await pool.query(
      `INSERT INTO auth_app.users (username, name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, 'admin', true)
       RETURNING id, username, name, email, role, is_active, created_at;`,
      [username, name, email, passwordHash]
    );

    const createdAdmin = insertResult.rows[0];

    console.log('\n\x1b[32m[SUCCESS]\x1b[0m Akun Admin demo berhasil dibuat!');
    console.log('----------------------------------------------------');
    console.log(`ID        : ${createdAdmin.id}`);
    console.log(`Username  : ${createdAdmin.username}`);
    console.log(`Nama      : ${createdAdmin.name}`);
    console.log(`Email     : ${createdAdmin.email}`);
    console.log(`Role      : ${createdAdmin.role}`);
    console.log(`Aktif     : ${createdAdmin.is_active}`);
    console.log(`Dibuat    : ${createdAdmin.created_at}`);
    console.log('----------------------------------------------------');
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    if (err.code === '23505') {
      console.error(
        '\x1b[31m[CONFLICT]\x1b[0m Pelanggaran constraint unik: Username atau email sudah terdaftar.'
      );
    } else {
      console.error('\x1b[31m[ERROR]\x1b[0m Gagal membuat akun admin:', err.message || error);
    }
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();

