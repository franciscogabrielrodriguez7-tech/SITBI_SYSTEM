import 'dotenv/config';

export const env = {
  PORT: Number(process.env.PORT ?? 8000),
  DATABASE_URL: process.env.DATABASE_URL ?? 'mysql://root:admin@localhost:3306/sitbi_db',
  JWT_SECRET: process.env.JWT_SECRET ?? 'sitbi-secreto-sena-reto-d',
  JWT_EXPIRES: process.env.JWT_EXPIRES ?? '8h',
};
