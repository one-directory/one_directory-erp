// Creates an admin account, or gives an existing account a new password and admin rights.
// Run it with: npm run create-admin
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import nextEnv from '@next/env';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const MIN_PASSWORD_LENGTH = 12;

// Same .env files, in the same order, as the ERP itself
nextEnv.loadEnvConfig(process.cwd());

let hideTyping = false;
const screen = new Writable({
  write(chunk, _encoding, done) {
    if (!hideTyping) process.stdout.write(chunk);
    done();
  },
});
const prompt = createInterface({ input: process.stdin, output: screen, terminal: true });
prompt.on('SIGINT', () => {
  console.log('\nStopped. Nothing was changed.');
  process.exit(1);
});

const ask = async (question) => (await prompt.question(question)).trim();

async function askPassword(question) {
  process.stdout.write(question);
  hideTyping = true;
  const answer = await prompt.question('');
  hideTyping = false;
  process.stdout.write('\n');
  return answer;
}

async function chooseEmail() {
  for (;;) {
    const email = (await ask('Email: ')).toLowerCase();
    if (/^\S+@\S+\.\S+$/.test(email)) return email;
    console.log('That is not an email address.');
  }
}

async function chooseName() {
  for (;;) {
    const name = await ask('Full name: ');
    if (name) return name;
  }
}

async function choosePassword() {
  for (;;) {
    const password = await askPassword(`Password (${MIN_PASSWORD_LENGTH} characters or more, hidden): `);
    if (password.length < MIN_PASSWORD_LENGTH) {
      console.log(`Too short. Use at least ${MIN_PASSWORD_LENGTH} characters.`);
    } else if (password !== (await askPassword('Same password again: '))) {
      console.log('The two passwords are different. Try again.');
    } else {
      return password;
    }
  }
}

async function main(prisma) {
  const { host, pathname } = new URL(process.env.DATABASE_URL);
  console.log(`Database: ${pathname.slice(1)} on ${host}\n`);

  const email = await chooseEmail();
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    console.log(`\n${existing.name} already has an account (${existing.role}${existing.isActive ? '' : ', deactivated'}).`);
    const answer = await ask('Set a new password and make it an active admin account? (y/N) ');
    if (!/^y(es)?$/i.test(answer)) {
      console.log('Nothing was changed.');
      return;
    }
  }

  const name = existing?.name ?? (await chooseName());
  const passwordHash = await bcrypt.hash(await choosePassword(), 10);
  const account = { passwordHash, role: 'ADMIN', isActive: true };

  await prisma.user.upsert({
    where: { email },
    update: account,
    create: { ...account, email, name },
  });
  console.log(`\nDone. ${name} can now sign in as an admin.`);
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env and fill it in first.');
  process.exit(1);
}

const prisma = new PrismaClient({ log: [] });
try {
  await main(prisma);
} catch (error) {
  console.error(`\nNothing was changed. ${error.message.trim()}`);
  process.exitCode = 1;
} finally {
  prompt.close();
  await prisma.$disconnect();
}
